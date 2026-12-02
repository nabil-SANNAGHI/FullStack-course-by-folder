// file: examples/1.6/solutions/ex-reserve-stock.mts
// Solution to "Challenge: reserve stock" (Section 1.6.10), from the starter
// examples/1.6/exercises/ex-reserve-stock.mts.

export type Audit = (line: string) => Promise<void>; // writes one audit record

export class Inventory {
  readonly #stock: Map<string, number>;
  readonly #audit: Audit;
  // Per SKU, the promise of the last reservation queued for it: a promise chain
  readonly #tails = new Map<string, Promise<void>>();

  constructor(stock: Iterable<[string, number]>, audit: Audit) {
    this.#stock = new Map(stock);
    this.#audit = audit;
  }

  stockOf(sku: string): number {
    return this.#stock.get(sku) ?? 0;
  }

  // Not async: it chains this reservation after the previous one for the same SKU,
  // so each read-await-write runs alone for its SKU and in call order.
  reserve(sku: string, qty: number, who: string): Promise<void> {
    const previous = this.#tails.get(sku) ?? Promise.resolve();
    const run = previous.then(() => this.#reserveNow(sku, qty, who));
    // The stored tail never rejects, so one failed reservation does not block the
    // SKU; the caller still sees the failure through run.
    this.#tails.set(sku, run.then(() => undefined, () => undefined));
    return run;
  }

  // The starter's read, check, audit and write, now run one at a time per SKU
  async #reserveNow(sku: string, qty: number, who: string): Promise<void> {
    const current = this.stockOf(sku);
    if (current < qty) throw new RangeError(`not enough ${sku} for ${who}`);
    await this.#audit(`${who} reserves ${qty} ${sku}`);
    this.#stock.set(sku, current - qty); // nothing else for this SKU ran meanwhile
  }
}
