// Starter for the exercise "Guided: private stock" (Section 1.3.10). Copy this file
// to examples/1.3/solutions/ex-private-stock.mts and fix it there.
class Stock {
  readonly sku: string;
  private onHand: number; // TypeScript private: checked by tsc only (Section 1.3.5)
  private reserved = 0;

  constructor(sku: string, onHand: number) {
    this.sku = sku;
    this.onHand = onHand;
  }

  available(): number {
    return this.onHand - this.reserved;
  }
}

const mugs = new Stock("MUG", 10);
// A support script "releases" reservations with bracket access, which tsc allows.
mugs["reserved"] = -5; // Bug: nothing stops a negative reservation
console.log(`available: ${mugs.available()} of 10`);
