// file: examples/4.1/reset-trap.mts (a 300 ms block right after reset())
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const gap = Number(process.argv[2] ?? "0");
const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

await sleep(100);
h.reset();
if (gap > 0) await sleep(gap);
const end = performance.now() + 300;
while (performance.now() < end) { /* a 300 ms block */ }
await sleep(100);
h.disable();
console.log(`gap ${gap} ms after reset: max=${(h.max / 1e6).toFixed(1)} ms`,
  `count=${h.count}`);
