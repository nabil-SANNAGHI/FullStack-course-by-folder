// file: examples/1.3/broken/ts-private-bypass.mts
class Stock {
  readonly sku: string;
  private onHand: number; // TypeScript private: checked by tsc, erased at run time
  private reserved = 0;
  protected note = ""; // protected: also usable in subclasses

  constructor(sku: string, onHand: number) {
    this.sku = sku;
    this.onHand = onHand;
  }

  reserve(quantity: number): void {
    if (quantity < 1 || quantity > this.available()) {
      throw new RangeError(`cannot reserve ${quantity}`);
    }
    this.reserved += quantity;
  }

  available(): number {
    return this.onHand - this.reserved;
  }
}

const mugs = new Stock("MUG", 10);
mugs.reserve(3);
mugs.reserved = 5; // tsc error
mugs.sku = "CUP"; // tsc error
mugs.note = "x"; // tsc error
mugs["reserved"] = -5; // bug: bracket access skips the private check
console.log(mugs.available(), Object.keys(mugs));
