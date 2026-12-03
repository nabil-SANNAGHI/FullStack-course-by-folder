// file: examples/1.6/solutions/ex-with-timeout.test.mts
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { withTimeout } from "./ex-with-timeout.mts";

// Simulated work: fulfills with value after ms (the global, mockable setTimeout)
function after(ms: number, value: number): Promise<number> {
  return new Promise<number>((resolve) => setTimeout(() => resolve(value), ms));
}

test("work first: its value, and the timer is cleared", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const cleared = mock.method(globalThis, "clearTimeout"); // a spy that counts calls
  const result = withTimeout(after(50, 7), 100);
  mock.timers.tick(50);
  const value = await result;
  const clears = cleared.mock.callCount();
  mock.restoreAll(); // undo the spy and the fake timers before asserting
  mock.timers.reset();
  assert.equal(value, 7);
  assert.equal(clears, 1); // 0 if withTimeout forgets clearTimeout
});

test("limit first: rejects with a timeout error", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const result = withTimeout(after(500, 7), 100);
  mock.timers.tick(100);
  await assert.rejects(result, { message: "timed out after 100 ms" });
  mock.timers.reset();
});

test("work fails first: rejects with the work's error", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const result = withTimeout(Promise.reject(new Error("rate API down")), 100);
  await assert.rejects(result, { message: "rate API down" });
  mock.timers.reset();
});
