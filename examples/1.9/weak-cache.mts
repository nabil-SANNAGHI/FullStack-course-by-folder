// file: examples/1.9/weak-cache.mts
import { queryObjects } from "node:v8";

class OrderRow {
  readonly id: string;
  readonly totalMinor: number; // integer minor units (Section 1.4.5)
  constructor(id: string, totalMinor: number) {
    this.id = id;
    this.totalMinor = totalMinor;
  }
}

// WeakMap<K, V>: the type arguments name the key and value types (Section 1.11.2).
const weakTotals = new WeakMap<OrderRow, number>();
const strongTotals = new Map<OrderRow, number>();

// Each order exists only inside the loop: after it, only the caches refer to it.
function fill(cache: WeakMap<OrderRow, number> | Map<OrderRow, number>): void {
  for (let i = 0; i < 1_000; i += 1) {
    const row = new OrderRow(`A-${i}`, 1_250);
    cache.set(row, row.totalMinor);
  }
}

const live = (): number => queryObjects(OrderRow, { format: "count" });
const before = live();
fill(weakTotals);
console.log("live orders added by the WeakMap:", live() - before);
fill(strongTotals);
console.log("live orders added by the Map:", live() - before);
