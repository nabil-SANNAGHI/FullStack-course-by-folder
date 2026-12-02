// file: examples/1.3/stock.mts
class Stock {
  static #created = 0; // private and static: one hidden counter on the class

  readonly sku: string; // TypeScript readonly: assigned here or in the constructor only
  #onHand: number;
  #reserved = 0;

  constructor(sku: string, onHand: number) {
    this.sku = sku;
    this.#onHand = onHand;
    Stock.#created += 1;
  }

  static get created(): number {
    return Stock.#created; // read-only access to the hidden counter
  }

  #check(quantity: number): void {
    // a private method; Number.isInteger is true for whole numbers only
    if (!Number.isInteger(quantity) || quantity < 1) {
      // throw stops the function; error classes are Chapter 1.7
      throw new RangeError(`quantity must be a positive integer, got ${quantity}`);
    }
    if (quantity > this.available()) {
      throw new RangeError(`only ${this.available()} ${this.sku} available`);
    }
  }

  reserve(quantity: number): void {
    // the invariant (a rule that must always hold): 0 <= reserved <= onHand
    this.#check(quantity);
    this.#reserved += quantity;
  }

  available(): number {
    return this.#onHand - this.#reserved;
  }
}

const mugs = new Stock("MUG", 10);
mugs.reserve(3);
for (const quantity of [8, -1]) {
  try {
    mugs.reserve(quantity);
  } catch (error) {
    console.log(String(error));
  }
}
console.log(mugs.available(), Stock.created, mugs);
