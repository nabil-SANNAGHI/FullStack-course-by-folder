// file: examples/1.7/retry-page.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError, ValidationError } from "./app-error.mts";
import { retryPage } from "./retry-page.mts";
import type { Page, RetryOptions } from "./retry-page.mts";

interface FakeSupplier {
  calls: number;
  readonly load: (attempt: number) => Promise<Page>;
}

// Fails its first `failures` calls with `error`, then returns page 3.
function fakeSupplier(failures: number, error: Error): FakeSupplier {
  const supplier: FakeSupplier = {
    calls: 0,
    load: async (attempt) => {
      supplier.calls += 1;
      if (attempt <= failures) throw error;
      return { number: 3, refs: ["A-1001"] };
    },
  };
  return supplier;
}

const down = new AppError("503 from supplier", "SUPPLIER_DOWN", true);

// A gate: onRetry opens it just before each wait starts, so the test ticks
// only once the retry's setTimeout exists.
interface Setup {
  readonly options: RetryOptions;
  readonly waiting: () => Promise<void>; // resolves once a retry's wait has started
  readonly delays: number[]; // every wait onRetry was told about
}

function setup(signal: AbortSignal): Setup {
  let gate = Promise.withResolvers<void>();
  const delays: number[] = [];
  const options: RetryOptions = {
    attempts: 3,
    baseMs: 100,
    maxMs: 1000,
    signal,
    random: () => 1, // factor 1: waits of exactly 100 and 200 ms
    onRetry: (_attempt, _error, delayMs) => { // _: a parameter left unused
      delays.push(delayMs);
      gate.resolve();
    },
  };
  const waiting = async (): Promise<void> => {
    await gate.promise;
    gate = Promise.withResolvers<void>(); // ready for the next retry
  };
  return { options, waiting, delays };
}

test("waits 100 ms, then 200 ms, then succeeds", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const supplier = fakeSupplier(2, down);
  const { options, waiting, delays } = setup(new AbortController().signal);
  const result = retryPage(supplier.load, options);
  assert.equal(supplier.calls, 1); // the first try starts at once
  await waiting();
  t.mock.timers.tick(100);
  await waiting(); // try 2 failed too
  assert.equal(supplier.calls, 2);
  t.mock.timers.tick(200);
  assert.deepEqual(await result, { number: 3, refs: ["A-1001"] });
  assert.equal(supplier.calls, 3);
  assert.deepEqual(delays, [100, 200]);
});

test("a permanent error is not retried", async () => {
  const supplier = fakeSupplier(1, new ValidationError("bad page number"));
  const { options } = setup(new AbortController().signal);
  await assert.rejects(retryPage(supplier.load, options), { name: "ValidationError" });
  assert.equal(supplier.calls, 1);
});

test("an abort during the wait rejects and makes no new call", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const supplier = fakeSupplier(2, down);
  const controller = new AbortController();
  const { options, waiting } = setup(controller.signal);
  const result = retryPage(supplier.load, options);
  await waiting();
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(supplier.calls, 1);
});

test("gives up after the last attempt with every error", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const supplier = fakeSupplier(5, down);
  const { options, waiting } = setup(new AbortController().signal);
  const result = retryPage(supplier.load, options);
  await waiting();
  t.mock.timers.tick(100);
  await waiting();
  t.mock.timers.tick(200);
  await assert.rejects(result, (error: unknown) => {
    if (!(error instanceof AggregateError)) return false;
    assert.equal(error.message, "failed 3 times");
    assert.deepEqual(error.errors, [down, down, down]);
    return true;
  });
});
