// file: examples/1.3/solutions/ex-private-stock.mts
// Starts from examples/1.3/exercises/ex-private-stock.mts.
class Stock {
  readonly sku: string;
  #onHand: number; // #private: enforced by the engine at run time (Section 1.3.5)
  #reserved = 0;

  constructor(sku: string, onHand: number) {
    this.sku = sku;
    this.#onHand = onHand;
  }

  available(): number {
    return this.#onHand - this.#reserved;
  }

  // The only way to change #reserved, so the invariant 0 <= reserved <= onHand holds.
  reserve(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new RangeError(`quantity must be a positive integer, got ${quantity}`);
    }
    const available = this.available();
    if (quantity > available) {
      throw new RangeError(`only ${available} ${this.sku} available`);
    }
    this.#reserved += quantity;
  }
}

const mugs = new Stock("MUG", 10);
mugs.reserve(3);
for (const quantity of [-5, 8]) {
  try {
    mugs.reserve(quantity);
  } catch (error) {
    console.log(String(error));
  }
}
// The old script's write, without TypeScript's check: it only adds a public property.
Reflect.set(mugs, "reserved", -5);
console.log(`available: ${mugs.available()} of 10`, Object.keys(mugs));
