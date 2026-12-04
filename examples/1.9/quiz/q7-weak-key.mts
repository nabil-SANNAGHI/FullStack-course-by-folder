// file: examples/1.9/quiz/q7-weak-key.mts
interface Order {
  readonly id: string;
  readonly totalMinor: number;
}

const labels = new WeakMap<Order, string>();
let hits = 0;
let misses = 0;

function label(order: Order): string {
  const cached = labels.get(order);
  if (cached !== undefined) {
    hits += 1;
    return cached;
  }
  misses += 1;
  const text = `${order.id}: ${order.totalMinor} cents`;
  labels.set(order, text);
  return text;
}

const original: Order = { id: "A-1", totalMinor: 1_250 };
label(original);
label(original);
label({ id: "A-1", totalMinor: 1_250 }); // the same fields in a new object
const stored: Order[] = [original];
for (const order of stored) label(order);
console.log("hits:", hits, "misses:", misses);
