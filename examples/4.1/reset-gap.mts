// file: examples/4.1/reset-gap.mts (how long after reset() is a block invisible?)
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const gaps = [0, 1, 3, 5, 8, 12, 30];
const trials = 20;
const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

for (const gap of gaps) {
  let seen = 0;
  for (let t = 0; t < trials; t += 1) {
    const h = monitorEventLoopDelay({ resolution: 10 });
    h.enable();
    await sleep(100);
    h.reset();
    if (gap > 0) await sleep(gap);
    const end = performance.now() + 60;
    while (performance.now() < end) { /* a 60 ms block */ }
    await sleep(60);
    h.disable();
    if (h.max / 1e6 >= 50) seen += 1;
  }
  console.log(`gap ${gap} ms: block recorded in ${seen} of ${trials} trials`);
}
