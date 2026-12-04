// file: examples/1.9/cold-benchmark.mts
// The mistake: one timed call per version, no warm-up, so the result varies by run.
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

// "Cached": the same work plus a Map lookup and store. A new order always misses.
function cachedSubtotal(order: Order): number {
  const known = quotes.get(order.id);
  if (known !== undefined) return known;
  const total = subtotal(order);
  quotes.set(order.id, total);
  return total;
}

const lines: Line[] = [];
for (let i = 0; i < 50_000; i += 1) lines.push({ quantity: 2, unitMinor: 5 + (i % 7) });

const t0 = performance.now();
subtotal({ id: "A-1", lines }); // timed first, while subtotal is cold
const t1 = performance.now();
cachedSubtotal({ id: "A-2", lines }); // a miss: it runs subtotal again
const t2 = performance.now();
console.log("cached version faster:", t2 - t1 < t1 - t0);
