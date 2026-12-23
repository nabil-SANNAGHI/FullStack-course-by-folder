// file: acme-orders/server/test/restart-policy.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRestartPolicy } from "../src/cluster/restart-policy.mts";
import { EXIT_CONFIG, EXIT_FAILURE } from "../src/process-handlers.mts";

// The policy takes the time as an argument, so no test waits or reads a clock.
const options = { maxRestarts: 3, windowMs: 1_000, backoffMs: 25 };

test("the delay doubles and the fourth crash gives up", () => {
  const policy = createRestartPolicy(options);
  const decisions = [0, 1, 2, 3].map((at) => policy.onExit(at, false, EXIT_FAILURE));
  assert.deepEqual(decisions, [
    { action: "restart", delayMs: 25 },
    { action: "restart", delayMs: 50 },
    { action: "restart", delayMs: 100 },
    { action: "give-up", reason: "crash loop" },
  ]);
});

test("the delay keeps doubling for as long as the budget lasts", () => {
  const policy = createRestartPolicy({ ...options, maxRestarts: 6 });
  const delays = [0, 1, 2, 3, 4, 5].map((at) => {
    const decision = policy.onExit(at, false, EXIT_FAILURE);
    return decision.action === "restart" ? decision.delayMs : decision.action;
  });
  assert.deepEqual(delays, [25, 50, 100, 200, 400, 800]);
});

test("a crash leaves the window one millisecond before the window length", () => {
  const policy = createRestartPolicy({ ...options, maxRestarts: 2 });
  assert.deepEqual(policy.onExit(0, false, 1), { action: "restart", delayMs: 25 });
  assert.deepEqual(policy.onExit(500, false, 1), { action: "restart", delayMs: 50 });
  // At 999 the crash at 0 is still inside the window (999 < 1000): the limit holds.
  assert.deepEqual(policy.onExit(999, false, 1), {
    action: "give-up",
    reason: "crash loop",
  });
  // A fresh policy: at 1000 the crash at 0 has left, only the one at 500 counts.
  const later = createRestartPolicy({ ...options, maxRestarts: 2 });
  later.onExit(0, false, 1);
  later.onExit(500, false, 1);
  assert.deepEqual(later.onExit(1_000, false, 1), { action: "restart", delayMs: 50 });
});

test("a planned exit is left alone and not counted", () => {
  const policy = createRestartPolicy(options);
  for (let at = 0; at < 10; at++) {
    assert.deepEqual(policy.onExit(at, true, 0), { action: "leave" });
  }
  // Ten planned exits used no budget: the first crash still gets the first delay.
  assert.deepEqual(policy.onExit(10, false, null), { action: "restart", delayMs: 25 });
});

test("EXIT_CONFIG gives up at once and leaves the budget untouched", () => {
  const policy = createRestartPolicy(options);
  assert.deepEqual(policy.onExit(0, false, EXIT_CONFIG), {
    action: "give-up",
    reason: "invalid configuration",
  });
  assert.deepEqual(policy.onExit(1, true, EXIT_CONFIG), { action: "leave" });
  // Other codes (0 from a worker that left by itself, null for a signal) restart.
  assert.deepEqual(policy.onExit(2, false, 0), { action: "restart", delayMs: 25 });
  assert.deepEqual(policy.onExit(3, false, null), { action: "restart", delayMs: 50 });
});
