// file: examples/4.1/exercises/ex-alert/alert.test.mts
// TODO: write tests with fabricated LoopReport objects (no timers, no probe).
// Run: node --test examples/4.1/exercises/ex-alert/alert.test.mts
// The check (check-alert.mjs) breaks isDegraded five ways; your tests must notice.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Limits, type LoopReport, isDegraded } from "./alert.mts";

const limits: Limits = { maxP99Ms: 40, maxUtilization: 0.9 };

// A calm report; override one field per test.
const report = (over: Partial<LoopReport>): LoopReport => ({
  windowMs: 1000, utilization: 0.1, samples: 100,
  delayMeanMs: 1, delayP99Ms: 5, delayMaxMs: 9, ...over,
});

test("placeholder: replace with your tests", () => {
  assert.equal(typeof isDegraded, "function");
  assert.ok(report({}).samples > 0 && limits.maxP99Ms > 0);
});
