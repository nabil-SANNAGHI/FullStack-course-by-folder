// file: examples/4.1/solutions/ex-elu/elu.mts
import { performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

const SPAN_MS = 500;

async function sleeping(): Promise<void> {
  await sleep(SPAN_MS);
}

async function spinning(): Promise<void> {
  const end = performance.now() + SPAN_MS;
  while (performance.now() < end) { /* hold the thread */ }
}

async function timerLoop(): Promise<void> {
  const end = performance.now() + SPAN_MS;
  while (performance.now() < end) await sleep(20);
}

async function utilizationOf(work: () => Promise<void>): Promise<number> {
  const before = performance.eventLoopUtilization();
  await work();
  return performance.eventLoopUtilization(before).utilization;
}

for (const [name, work] of [["sleeping", sleeping], ["spinning", spinning],
  ["timerLoop", timerLoop]] as const) {
  console.log(`${name}: ${(await utilizationOf(work)).toFixed(4)}`);
}
