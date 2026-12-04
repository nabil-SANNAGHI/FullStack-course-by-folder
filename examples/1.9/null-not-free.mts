// file: examples/1.9/null-not-free.mts
import { collect } from "./gc-helper.mts";

interface Order {
  readonly id: string;
  readonly lines: number[];
}

interface OrderCache {
  current: Order | null;
  readonly history: Order[];
}

const cache: OrderCache = { current: null, history: [] };

function load(id: string): WeakRef<Order> {
  const order: Order = { id, lines: new Array(100_000).fill(7) };
  cache.current = order;
  cache.history.push(order); // a second path from the root, easy to forget
  return new WeakRef(order);
}

const probe = load("A-1");
cache.current = null; // "free the order"
await collect();
console.log("collected after current = null:", probe.deref() === undefined);

cache.history.length = 0; // setting length to 0 empties the array: the last path
await collect();
console.log("collected after emptying history:", probe.deref() === undefined);
