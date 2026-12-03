// file: examples/1.8/cjs/order-totals.mts
// An ES module with no top-level await, so CommonJS code may require() it.
export interface OrderRow {
  readonly id: string;
  readonly totalCents: number;
}

export function sumCents(rows: readonly OrderRow[]): number {
  return rows.reduce((sum, row) => sum + row.totalCents, 0);
}
