// file: examples/1.9/solutions/ex-weak-totals.mts
// Solution to "Independent: weak totals" (Section 1.9.9). Exports only.
export interface OrderRow {
  readonly id: string;
  readonly lineTotalsMinor: readonly number[]; // integer minor units (Section 1.4.5)
}

// Returns a caching version of compute: one result per order object. The WeakMap
// holds its keys weakly, so a cached order is freed once nothing else holds it.
export function cacheTotals(
  compute: (order: OrderRow) => number,
): (order: OrderRow) => number {
  const totals = new WeakMap<OrderRow, number>(); // one cache per cacheTotals() call
  return (order) => {
    const cached = totals.get(order);
    if (cached !== undefined) return cached;
    const total = compute(order);
    totals.set(order, total);
    return total;
  };
}
