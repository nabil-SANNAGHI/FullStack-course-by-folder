// file: examples/1.5/solutions/ex-largest-orders.mts
// Solution to "Guided: largest orders" (Section 1.5.9), from the starter
// examples/1.5/exercises/ex-largest-orders.mts. This module only exports; the demo is
// in ex-largest-orders-demo.mts.
export interface Order {
  readonly id: string;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

// toSorted sorts a copy, so the caller's array keeps its order. The comparator
// subtracts numbers (largest first); a tie gives 0, so || falls through to the id.
export function largestOrders(orders: readonly Order[], count: number): Order[] {
  return orders
    .toSorted((a, b) => b.totalMinor - a.totalMinor || a.id.localeCompare(b.id))
    .slice(0, count);
}
