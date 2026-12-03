// file: acme-orders/src/orders/total-cache.mts
// Memoization keyed by the Order object (Sections 1.9.4 and 2.10.3). Only placed and
// cancelled orders are cached: their lines can no longer change, because addLine
// refuses after place() or cancel() (Section 1.3.8). Policy: a cached order keeps the
// quote of its first read after leaving draft; later price or promotion changes do
// not reach it. The WeakMap does not keep an order alive (Section 1.9.4).
import type { Order } from "./order.mts";
import type { Pricer, Quote } from "./pricing.mts";

export class TotalCache {
  readonly #quotes = new WeakMap<Order, Quote>();
  readonly #pricer: Pricer;
  #computed = 0;

  constructor(pricer: Pricer) {
    this.#pricer = pricer;
  }

  // How many quotes were computed (calls to the pricer).
  get computed(): number {
    return this.#computed;
  }

  quoteFor(order: Order): Quote {
    const cached = this.#quotes.get(order);
    if (cached !== undefined) return cached;
    this.#computed += 1;
    const quote = this.#pricer(order.lines);
    if (order.status !== "draft") this.#quotes.set(order, quote); // lines are final
    return quote;
  }
}
