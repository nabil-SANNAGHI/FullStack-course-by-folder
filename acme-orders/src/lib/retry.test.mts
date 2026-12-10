// file: acme-orders/src/lib/retry.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { FeedPage } from "../orders/supplier-feed.mts";
import { AppError, ValidationError } from "./errors.mts";
import { backoffDelay, retry } from "./retry.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const down = new AppError("SUPPLIER_UNAVAILABLE", "503 from supplier", {
  retryable: true,
});

// Fails with `error` on every call; counts the calls.
function failing(
  error: Error,
): { operation: () => Promise<FeedPage>; calls: () => number } {
  let calls = 0;
  const operation = async (): Promise<FeedPage> => {
    calls += 1;
    throw error;
  };
  return { operation, calls: () => calls };
}

test("backoffDelay doubles from the base up to the cap", () => {
  const delays = [1, 2, 3, 4, 5].map((n) => backoffDelay(n, 100, 1000));
  assert.deepEqual(delays, [100, 200, 400, 800, 1000]);
});

test("gives up after the last attempt with every error", async () => {
  const { operation, calls } = failing(down);
  const options = { attempts: 3, baseDelayMs: 0, maxDelayMs: 0 }; // waits of 0 ms
  await assert.rejects(retry(operation, options), (error: unknown) => {
    if (!(error instanceof AggregateError)) return false;
    assert.equal(error.message, "failed 3 times");
    assert.deepEqual(error.errors, [down, down, down]);
    return true;
  });
  assert.equal(calls(), 3);
});

test("a permanent error is tried once and passed on unchanged", async () => {
  const { operation, calls } = failing(new ValidationError("bad cursor"));
  const options = { attempts: 3, baseDelayMs: 0, maxDelayMs: 0 };
  await assert.rejects(retry(operation, options), { name: "ValidationError" });
  assert.equal(calls(), 1);
});

test("an abort during the wait rejects at once and makes no new call", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] }); // the 100 ms wait never fires
  const { operation, calls } = failing(down);
  const controller = new AbortController();
  const waiting = Promise.withResolvers<void>(); // opened when the wait starts
  const result = retry(operation, {
    attempts: 3,
    baseDelayMs: 100,
    maxDelayMs: 1000,
    signal: controller.signal,
    onRetry: () => waiting.resolve(),
  });
  await waiting.promise;
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(calls(), 1);
});

test("a bad attempts value rejects with RangeError before any call", async () => {
  const { operation, calls } = failing(down);
  const options = { attempts: 0, baseDelayMs: 0, maxDelayMs: 0 };
  await assert.rejects(retry(operation, options), RangeError);
  assert.equal(calls(), 0);
});

// Section 1.11.9: retry is generic, so the result type is whatever the operation gives.
test("retry returns the operation's own type: a number", async () => {
  const options = { attempts: 2, baseDelayMs: 0, maxDelayMs: 0 };
  const value = await retry(async (attempt) => attempt * 10, options);
  const exact: Equal<typeof value, number> = true; // type test: harmless to run
  assert.equal(exact, true);
  assert.equal(value, 10);
});
