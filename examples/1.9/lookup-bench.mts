// file: examples/1.9/lookup-bench.mts
import { measure } from "./measure.mts";

interface OrderRow {
  readonly id: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
}

const orders: OrderRow[] = [];
for (let i = 0; i < 10_000; i += 1) orders.push({ id: `A-${i}`, totalMinor: 100 + i });
const byId = new Map<string, OrderRow>(orders.map((order) => [order.id, order]));

// 1,000 ids spread over the whole list (every tenth order), fixed: no Math.random.
const wanted: string[] = [];
for (let i = 0; i < 1_000; i += 1) wanted.push(`A-${i * 10}`);

function withFind(): number {
  let sum = 0;
  for (const id of wanted) {
    sum += orders.find((order) => order.id === id)?.totalMinor ?? 0;
  }
  return sum;
}

function withMap(): number {
  let sum = 0;
  for (const id of wanted) sum += byId.get(id)?.totalMinor ?? 0;
  return sum;
}

console.log("same result:", withFind() === withMap());
const options = { warmup: 5, samples: 9 };
const findMs = measure(withFind, options);
const mapMs = measure(withMap, options);
console.log("Map.get at least 10x faster:", findMs >= 10 * mapMs);
if (process.argv.includes("--times")) {
  console.log(`find: ${findMs.toFixed(3)} ms, Map.get: ${mapMs.toFixed(3)} ms`);
}
