// file: examples/1.9/cold-benchmark-fixed.mts
// The fix: warm both versions up, then compare medians of many samples.
import { measure } from "./measure.mts";

interface Line {
  readonly quantity: number;
  readonly unitMinor: number; // integer minor units (Section 1.4.5)
}

interface Order {
  readonly id: string;
  readonly lines: readonly Line[];
}

function subtotal(order: Order): number {
  let sum = 0;
  for (const line of order.lines) sum += line.quantity * line.unitMinor;
  return sum;
}

const quotes = new Map<string, number>();

function cachedSubtotal(order: Order): number {
  const known = quotes.get(order.id);
  if (known !== undefined) return known;
  const total = subtotal(order);
  quotes.set(order.id, total);
  return total;
}

const lines: Line[] = [];
for (let i = 0; i < 50_000; i += 1) lines.push({ quantity: 2, unitMinor: 5 + (i % 7) });

// Every run prices a new order, as production does, so the cache always misses.
let next = 0;
function newOrder(): Order {
  next += 1;
  return { id: `A-${next}`, lines };
}

const options = { warmup: 200, samples: 21 };
const plainMs = measure(() => subtotal(newOrder()), options);
const cachedMs = measure(() => cachedSubtotal(newOrder()), options);

console.log("cache misses:", quotes.size);
console.log("cached version at least 2x faster:", plainMs >= 2 * cachedMs);
if (process.argv.includes("--times")) {
  console.log(`plain: ${plainMs.toFixed(3)} ms, cached: ${cachedMs.toFixed(3)} ms`);
}
