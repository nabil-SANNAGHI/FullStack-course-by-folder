// file: examples/4.10/gc-floor.mts
// Handles 10 batches of 1,000 "requests". The leaky handler keeps each request's
// 4 KB of numbers forever, the fixed one lets it go. After each batch a forced full
// collection (gc(), Section 1.9.2) gives the heap floor.
// Usage: node --expose-gc examples/4.10/gc-floor.mts            verdict (stable)
//        node --expose-gc examples/4.10/gc-floor.mts --table    the columns, vary
import { getHeapStatistics } from "node:v8";

const maybeGc = (globalThis as { gc?: () => void }).gc;
if (maybeGc === undefined) throw new Error("run with node --expose-gc");
const gc: () => void = maybeGc;

const MIB = 1024 * 1024;
const used = (): number => getHeapStatistics().used_heap_size / MIB;

function run(keep: boolean): { between: number[]; floor: number[] } {
  const kept: number[][] = [];
  const between: number[] = [];
  const floor: number[] = [];
  for (let batch = 0; batch < 10; batch++) {
    for (let i = 0; i < 1_000; i++) {
      const body = new Array<number>(500).fill(batch * 1_000 + i);
      if (keep) kept.push(body);
    }
    between.push(used());
    gc();
    floor.push(used());
  }
  return { between, floor };
}

const fixed = run(false);
gc();
const leaky = run(true);
const rises = leaky.floor.every((f, i, all) => i === 0 || f > (all[i - 1] ?? 0));
const flat = Math.max(...fixed.floor) - Math.min(...fixed.floor) < 1;

if (process.argv[2] === "--table") {
  console.log("batch  fixed:before  floor   leaky:before  floor   (MiB)");
  for (let i = 0; i < 10; i++) {
    const cells = [fixed.between[i], fixed.floor[i], leaky.between[i], leaky.floor[i]];
    const [a, b, c, d] = cells.map((n) => (n ?? 0).toFixed(1).padStart(8));
    console.log(`${String(i + 1).padStart(5)} ${a}  ${b}  ${c}  ${d}`);
  }
} else {
  console.log(`leaky floor rose at every checkpoint: ${rises}`);
  console.log(`fixed floor stayed within 1 MiB: ${flat}`);
}
