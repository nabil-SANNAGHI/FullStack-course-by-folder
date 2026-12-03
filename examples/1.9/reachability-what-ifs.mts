// file: examples/1.9/reachability-what-ifs.mts
import { collect } from "./gc-helper.mts";

interface Order {
  readonly id: string;
  readonly lines: number[];
}

function makeOrder(id: string): Order {
  return { id, lines: new Array(100_000).fill(7) };
}

// What if a module-level array also holds the order?
const recent: Order[] = []; // a module binding: a root
let first: Order | null = makeOrder("A-1");
recent.push(first);
const firstProbe = new WeakRef(first);
first = null;

// What if a closure that is still referenced captured the order (Section 1.1.5)?
function lineCounter(order: Order): () => number {
  return () => order.lines.length;
}
let second: Order | null = makeOrder("A-2");
const countLines = lineCounter(second); // kept in a module binding
const secondProbe = new WeakRef(second);
second = null;

await collect();
console.log("held by a module array, collected:", firstProbe.deref() === undefined);
console.log("held by a live closure, collected:", secondProbe.deref() === undefined);
console.log("closure still works:", countLines(), "lines in", recent.length, "order");
