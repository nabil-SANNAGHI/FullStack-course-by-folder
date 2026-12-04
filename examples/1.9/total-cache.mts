// file: examples/1.9/total-cache.mts
export class OrderRow {
  readonly id: string;
  status: "draft" | "placed";
  readonly lineTotalsMinor: number[]; // integer minor units (Section 1.4.5)
  constructor(id: string, status: "draft" | "placed", lineTotalsMinor: number[]) {
    this.id = id;
    this.status = status;
    this.lineTotalsMinor = lineTotalsMinor;
  }
}

// Remembers each placed order's total for exactly as long as the order lives.
export class TotalCache {
  readonly #totals = new WeakMap<OrderRow, number>();
  #computed = 0;

  get computed(): number {
    return this.#computed; // how many totals were calculated (misses)
  }

  total(order: OrderRow): number {
    const cached = this.#totals.get(order);
    if (cached !== undefined) return cached;
    this.#computed += 1;
    const sum = order.lineTotalsMinor.reduce((a, b) => a + b, 0);
    // A draft's lines can still change, so only placed orders are cached.
    if (order.status !== "draft") this.#totals.set(order, sum);
    return sum;
  }
}
