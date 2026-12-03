// file: examples/1.7/solutions/ex-retry-bugs.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { retry, retryDelay, TransientError, ValidationError } from "./ex-retry-bugs.mts";
import type { RetryOptions } from "./ex-retry-bugs.mts";

function options(signal: AbortSignal): RetryOptions {
  return { attempts: 5, baseMs: 100, maxMs: 1000, signal, random: () => 1 };
}

// Throws each error in turn, then answers "page 1"; counts its calls.
function failing(...errors: Error[]): { calls: number; run: () => Promise<string> } {
  const fake = {
    calls: 0,
    run: async (): Promise<string> => {
      fake.calls += 1;
      const error = errors[fake.calls - 1];
      if (error !== undefined) throw error;
      return "page 1";
    },
  };
  return fake;
}

// Lets queued promise callbacks run, so the retry reaches its next setTimeout.
async function settle(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
}

const busy = new TransientError("supplier busy");

test("waits are capped at maxMs", () => {
  const settings = options(new AbortController().signal);
  const delays = [1, 2, 3, 4, 5].map((n) => retryDelay(n, settings));
  assert.deepEqual(delays, [100, 200, 400, 800, 1000]);
});

test("a rejection is retried until the third call succeeds", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const fake = failing(busy, busy);
  const result = retry(fake.run, options(new AbortController().signal));
  await settle();
  t.mock.timers.tick(100);
  await settle();
  t.mock.timers.tick(200);
  assert.equal(await result, "page 1");
  assert.equal(fake.calls, 3);
});

test("a ValidationError is not retried", async () => {
  const fake = failing(new ValidationError("row 7: quantity is -1"));
  const result = retry(fake.run, options(new AbortController().signal));
  await assert.rejects(result, { name: "ValidationError" });
  assert.equal(fake.calls, 1);
});

test("an abort during the wait stops the retries at once", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const fake = failing(busy, busy);
  const controller = new AbortController();
  let outcome = "pending";
  retry(fake.run, options(controller.signal)).then(
    (value) => {
      outcome = `fulfilled: ${value}`;
    },
    (error: unknown) => {
      outcome = `rejected: ${String(error)}`;
    },
  );
  await settle(); // the first try failed; the first wait has started
  controller.abort(new Error("import cancelled"));
  await settle(); // no timer tick: the abort alone must end the retry
  assert.equal(outcome, "rejected: Error: import cancelled");
  t.mock.timers.tick(1000); // a wait that ignored the abort would end now
  await settle();
  assert.equal(fake.calls, 1);
});
