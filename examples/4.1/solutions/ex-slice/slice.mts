// file: examples/4.1/solutions/ex-slice/slice.mts
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

const JOB_MS = 600;
const SLICE_MS = Number(process.argv[2] ?? "10"); // 10 ms by default
const RESOLUTION_MS = 10;

function spin(ms: number): void {
  const end = performance.now() + ms;
  while (performance.now() < end) { /* hold the thread */ }
}

const nextTurn = (): Promise<void> => new Promise((done) => setImmediate(done));

async function job(): Promise<void> {
  for (let left = JOB_MS; left > 0; left -= SLICE_MS) {
    spin(Math.min(SLICE_MS, left));
    await nextTurn();
  }
}

const histogram = monitorEventLoopDelay({ resolution: RESOLUTION_MS });
histogram.enable();
await sleep(30); // the reset trap (Section 4.1.8): let the histogram settle first
await job();
await sleep(10);
histogram.disable();
const p99 = Math.max(0, histogram.percentile(99) / 1e6 - RESOLUTION_MS);
console.log(`slice ${SLICE_MS} ms: p99 delay ${p99.toFixed(1)} ms`);
