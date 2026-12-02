// file: examples/1.5/solutions/ex-lazy-export.mts
// Solution to "Challenge: lazy export" (Section 1.5.9), from the starter
// examples/1.5/exercises/ex-lazy-export.mts. This module only exports; the demo is in
// ex-lazy-export-demo.mts.
export interface OrderRow {
  readonly id: string;
  readonly status: "draft" | "placed";
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

// The starter's rows, made one at a time: nothing is read until a consumer pulls
export function* readOrders(count: number): Generator<OrderRow, void, undefined> {
  for (let i = 0; i < count; i += 1) {
    const status = i % 3 === 0 ? "placed" : "draft"; // every third order is placed
    yield { id: `A-${i}`, status, totalMinor: 1000 + i };
  }
}

// Lazy helpers: take(limit) stops pulling from the source after limit lines
export function exportFirst(source: Iterable<OrderRow>, limit: number): string[] {
  return Iterator.from(source)
    .filter((order) => order.status === "placed")
    .map((order) => `${order.id},${order.totalMinor}`)
    .take(limit)
    .toArray();
}
