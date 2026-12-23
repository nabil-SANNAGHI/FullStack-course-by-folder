// file: examples/4.10/timerify.mts
// timerify: 200 sync calls into a histogram, an async call, a 'function' entry.
// Usage: node examples/4.10/timerify.mts [--samples]   (--samples prints the durations)
import { createHistogram, performance, PerformanceObserver } from "node:perf_hooks";

const samples = process.argv.includes("--samples");
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
function priceOrder(cents: number): number {
  let total = 0;
  for (let i = 0; i < 10_000; i++) total += (cents + i) % 97;
  return total;
}

const calls = createHistogram();
const timed = performance.timerify(priceOrder, { histogram: calls });
for (let i = 0; i < 200; i++) timed(i);
const [p50, p99] = [calls.percentile(50), calls.percentile(99)];
const waits = createHistogram();
await performance.timerify(() => sleep(50), { histogram: waits })();

if (samples) {
  console.log(`sync: p50 ${p50} ns, p99 ${p99} ns`);
  console.log(`async: mean ${(waits.mean / 1e6).toFixed(1)} ms for a 50 ms wait`);
} else {
  console.log(`sync: count ${calls.count}, p50 <= p99: ${p50 <= p99}`);
  console.log(`async: count ${waits.count}, mean over 49 ms: ${waits.mean > 49e6}`);
  const seen = new Promise<void>((done) => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries() as Array<PerformanceEntry & { detail: unknown }>;
      for (const e of entries) console.log(e.entryType, e.name, e.detail);
      observer.disconnect();
      done();
    });
    observer.observe({ entryTypes: ["function"] });
  });
  const checkout = (id: string, qty: number): string => id + qty;
  performance.timerify(checkout)("A-1", 2);
  await seen;
}
