// file: examples/4.1/per-iter.mts (interval mode against samplePerIteration)
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const mode = process.argv[2] === "iteration" ? "iteration" : "interval";
const h = monitorEventLoopDelay(
  mode === "iteration" ? { samplePerIteration: true } : { resolution: 10 });
h.enable();

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));
const ms = (ns: number): string => (ns / 1e6).toFixed(2);

await sleep(50);
const end = performance.now() + 100;
while (performance.now() < end) { /* a 100 ms block */ }
await sleep(50);
h.disable();
console.log(`${mode}: count=${h.count} min=${ms(h.min)} mean=${ms(h.mean)}`,
  `p99=${ms(h.percentile(99))} max=${ms(h.max)} ms`);
