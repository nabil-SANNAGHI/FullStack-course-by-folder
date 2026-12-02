// file: examples/1.3/solutions/ex-line-item.mts
// Amounts are integer cents (Section 1.2.2; minor units: Chapter 1.4).
export class LineItem {
  readonly sku: string;
  readonly unitPriceMinor: number;
  #quantity = 1;

  constructor(sku: string, quantity: number, unitPriceMinor: number) {
    this.sku = sku;
    this.unitPriceMinor = unitPriceMinor;
    this.quantity = quantity; // goes through the setter, so it is validated too
  }

  // A static factory: a method on the class that builds an instance.
  static of(sku: string, quantity: number, unitPriceMinor: number): LineItem {
    return new LineItem(sku, quantity, unitPriceMinor);
  }

  get quantity(): number {
    return this.#quantity;
  }

  set quantity(value: number) {
    if (!Number.isInteger(value) || value < 1) {
      throw new RangeError(`quantity must be a positive integer, got ${value}`);
    }
    this.#quantity = value;
  }

  get totalMinor(): number {
    return this.#quantity * this.unitPriceMinor; // computed on every read
  }
}
