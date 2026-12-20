// file: examples/4.1/solutions/ex-alert/alert.test.mts
// Run: node --test examples/4.1/solutions/ex-alert/alert.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Limits, type LoopReport, isDegraded } from "./alert.mts";

const limits: Limits = { maxP99Ms: 40, maxUtilization: 0.9 };

// A calm report; override one field per test.
const report = (over: Partial<LoopReport>): LoopReport => ({
  windowMs: 1000, utilization: 0.1, samples: 100,
  delayMeanMs: 1, delayP99Ms: 5, delayMaxMs: 9, ...over,
});

test("a calm report is healthy", () => {
  assert.equal(isDegraded(report({}), limits), false);
});

test("a p99 delay above the limit is degraded", () => {
  assert.equal(isDegraded(report({ delayP99Ms: 41 }), limits), true);
});

test("a utilization above the limit is degraded", () => {
  assert.equal(isDegraded(report({ utilization: 0.95 }), limits), true);
});

test("equal to a limit is not above it", () => {
  assert.equal(isDegraded(report({ delayP99Ms: 40 }), limits), false);
  assert.equal(isDegraded(report({ utilization: 0.9 }), limits), false);
});

test("the mean and the maximum alone do not decide", () => {
  assert.equal(isDegraded(report({ delayMeanMs: 90, delayMaxMs: 600 }), limits), false);
});
