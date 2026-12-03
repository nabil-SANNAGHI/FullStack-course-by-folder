// file: examples/1.9/cold-vs-warm.mts
import { measure } from "./measure.mts";

interface Line {
  readonly quantity: number;
  readonly unitMinor: number; // integer minor units (Section 1.4.5)
}

function subtotal(lines: readonly Line[]): number {
  let sum = 0;
  for (const line of lines) sum += line.quantity * line.unitMinor;
  return sum;
}

const lines: Line[] = [];
for (let i = 0; i < 50_000; i += 1) lines.push({ quantity: 2, unitMinor: 5 + (i % 7) });

const start = performance.now();
subtotal(lines); // the first call: the code is cold (not yet optimized)
const first = performance.now() - start;
const warm = measure(() => subtotal(lines), { warmup: 200, samples: 15 });

console.log("first call more than 5x the warm median:", first > 5 * warm);
// process.argv: the command-line arguments; --times adds the raw numbers, which vary.
if (process.argv.includes("--times")) {
  console.log(`first: ${first.toFixed(3)} ms, warm median: ${warm.toFixed(3)} ms`);
}
