// file: examples/4.1/delay-elu.mts (loop delay and utilization, two windows)
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function spin(ms: number): void {
  const end = performance.now() + ms;
  while (performance.now() < end) { /* hold the thread */ }
}

const ms = (ns: number): string => (ns / 1e6).toFixed(2);

async function window(name: string, work: () => Promise<void>): Promise<void> {
  h.reset();
  const before = performance.eventLoopUtilization();
  await work();
  const elu = performance.eventLoopUtilization(before);
  console.log(`${name}: elu=${elu.utilization.toFixed(3)} min=${ms(h.min)}`,
    `mean=${ms(h.mean)} p99=${ms(h.percentile(99))} max=${ms(h.max)} ms`,
    `count=${h.count}`);
}

await window("idle 500 ms", () => sleep(500));
await window("5 x 50 ms blocks", async () => {
  for (let i = 0; i < 5; i++) {
    await sleep(50);
    spin(50);
  }
});
h.disable();
console.log("keys:", Object.keys(performance.eventLoopUtilization()).join(","));
