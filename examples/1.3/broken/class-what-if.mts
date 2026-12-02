// file: examples/1.3/broken/class-what-if.mts
class Line {
  static created = 0;
  readonly sku: string;

  constructor(sku: string) {
    this.sku = sku;
    Line.created += 1;
  }

  describe(): string {
    return `line ${this.sku}`;
  }
}

class GiftLine extends Line {} // no describe of its own: the inherited one runs

try {
  Line("MUG"); // 1. called without new
} catch (error) {
  console.log(String(error));
}
const gift = new GiftLine("CARD");
console.log(gift.describe()); // 2. not overridden
console.log(gift.created, Line.created); // 3. a static read through an instance
