// file: examples/1.8/split/totals.mts
export function totalCents(orders: readonly { totalCents: number }[]): number {
  return orders.reduce((sum, order) => sum + order.totalCents, 0);
}

// Exported, but nothing imports it.
export function averageCents(orders: readonly { totalCents: number }[]): number {
  return Math.round(totalCents(orders) / orders.length);
}
