// file: acme-orders/server/test/loop-probe.test.mts
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { startLoopProbe } from "../src/loop-probe.mts";

function block(ms: number): void {
  const end = performance.now() + ms;
  while (performance.now() < end) { /* hold the thread */ }
}

test("an idle loop shows low utilization and small delay", async () => {
  const probe = startLoopProbe(10);
  await sleep(200);
  const report = probe.report();
  probe.stop();
  assert.ok(report.samples >= 5, `samples ${report.samples}`);
  assert.ok(report.utilization < 0.5, `utilization ${report.utilization}`);
  assert.ok(report.delayMeanMs < 50, `mean ${report.delayMeanMs}`);
});

test("a 150 ms block shows as delay and as utilization", async () => {
  const probe = startLoopProbe(10);
  // Sleep first: a block that starts right after a histogram reset is not
  // recorded (the reset trap, Section 4.1.8), and the probe has just started.
  await sleep(50);
  block(150);
  await sleep(10);
  const report = probe.report();
  probe.stop();
  assert.ok(report.delayMaxMs >= 100, `max ${report.delayMaxMs}`);
  assert.ok(report.utilization > 0.4, `utilization ${report.utilization}`);
});

test("report() starts a new window and returns a plain object", async () => {
  const probe = startLoopProbe(10);
  await sleep(100);
  const first = probe.report();
  await sleep(100);
  const second = probe.report();
  probe.stop();
  assert.deepEqual(JSON.parse(JSON.stringify(first)), first);
  assert.ok(second.windowMs < first.windowMs + 100, `window ${second.windowMs}`);
  assert.ok(second.samples <= 12, `samples ${second.samples}`);
});
