// file: examples/4.10/marks-buffer.mts
// The trap: marks and measures stay in the global timeline until cleared.
// Usage: node examples/4.10/marks-buffer.mts [--samples]  (--samples prints heapUsed)
import { performance, PerformanceObserver } from "node:perf_hooks";

const samples = process.argv.includes("--samples");
const mib = (): string => (process.memoryUsage().heapUsed / 2 ** 20).toFixed(0);
const heapBefore = mib();

for (let i = 0; i < 20_000; i++) { // one "request" per turn
  performance.mark("start");
  performance.mark("end");
  performance.measure("request", "start", "end");
}
type Kind = "mark" | "measure";
const count = (kind: Kind): number => performance.getEntriesByType(kind).length;
if (samples) {
  console.log(`heapUsed ${heapBefore} -> ${mib()} MiB after 60,000 entries`);
} else {
  console.log(`marks ${count("mark")}, measures ${count("measure")}`);
  performance.clearMarks();
  performance.clearMeasures();
  console.log(`after clear: ${performance.getEntries().length} entries`);

  const seen = new Promise<number>((done) => {
    const observer = new PerformanceObserver((list) => done(list.getEntries().length));
    observer.observe({ entryTypes: ["measure"] });
  });
  for (let i = 0; i < 100; i++) performance.measure("request", { start: 0 });
  console.log(`observer saw ${await seen}; buffer still holds ${count("measure")}`);
}
