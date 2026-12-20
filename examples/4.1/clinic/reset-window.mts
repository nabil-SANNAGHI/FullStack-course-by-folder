// file: examples/4.1/clinic/reset-window.mts
// usage: node reset-window.mts <gap ms after reset()>
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const gap = Number(process.argv[2] ?? "0");
const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const histogram = monitorEventLoopDelay({ resolution: 10 });
histogram.enable();
await sleep(100);

histogram.reset(); // a new window starts here
const before = performance.eventLoopUtilization();
if (gap > 0) await sleep(gap);
const end = performance.now() + 300;
while (performance.now() < end) { /* a 300 ms synchronous block */ }
await sleep(100);

const elu = performance.eventLoopUtilization(before).utilization;
histogram.disable();
console.log(`gap ${gap} ms: max=${(histogram.max / 1e6).toFixed(1)} ms`,
  `count=${histogram.count} elu=${elu.toFixed(2)}`);
