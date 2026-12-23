// file: examples/4.10/gc-observer.mts
// Counts the 'gc' performance entries of the same allocation loop, by detail.kind.
// Usage: node examples/4.10/gc-observer.mts            checks (stable)
//        node examples/4.10/gc-observer.mts --counts   counts and ms, numbers vary
import { constants, PerformanceObserver } from "node:perf_hooks";
import { setTimeout as sleep } from "node:timers/promises";

const names = new Map<number, string>();
for (const [name, value] of Object.entries(constants)) {
  if (name.startsWith("NODE_PERFORMANCE_GC_") && !name.includes("FLAGS")) {
    names.set(value, name.replace("NODE_PERFORMANCE_GC_", "").toLowerCase());
  }
}

interface GcDetail {
  kind: number;
  flags: number;
}
interface GcEntry extends PerformanceEntry {
  detail: GcDetail;
}
const counts = new Map<string, number>();
let totalMs = 0;
let seen = 0;
let first = "";
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    const detail = (entry as GcEntry).detail;
    const kind = names.get(detail.kind) ?? `kind ${detail.kind}`;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    totalMs += entry.duration;
    seen += 1;
    if (first === "") {
      const { kind: k, flags } = detail;
      first = `${entry.name} ${entry.entryType} kind=${k} flags=${flags}`;
    }
  }
});
observer.observe({ entryTypes: ["gc"] });

const kept: string[][] = [];
for (let i = 0; i < 400_000; i++) {
  const row = [`order-${i}`, `sku-${i % 97}`];
  if (i % 4 === 0) kept.push(row);
}
await sleep(100);
observer.disconnect();

if (process.argv[2] === "--counts") {
  const listed = [...counts].sort().map(([kind, n]) => `${kind}=${n}`).join(" ");
  console.log(`entries ${seen}: ${listed}, total ${totalMs.toFixed(1)} ms`);
  console.log(`first entry: ${first}`);
} else {
  const listed = [...names].sort((a, b) => a[0] - b[0]).map(([v, n]) => `${n}=${v}`);
  console.log(`kind constants: ${listed.join(", ")}`);
  console.log(`entries arrived: ${seen > 0}, kept ${kept.length} rows`);
  console.log(`entryType is gc: ${first.includes(" gc ")}`);
}
