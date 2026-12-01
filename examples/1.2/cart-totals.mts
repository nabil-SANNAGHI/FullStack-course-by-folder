// file: examples/1.2/cart-totals.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPriceMinor: number; // integer minor units (cents), Section 1.2.2
}

interface Cart {
  readonly name: string;
  totalMinor: number;
  add(this: Cart, line: Line): void;
  addAll(this: Cart, lines: readonly Line[]): void;
  label(this: Cart): string;
}

const cart: Cart = {
  name: "acme-web",
  totalMinor: 0,
  add(line) {
    this.totalMinor += line.quantity * line.unitPriceMinor;
  },
  addAll(lines) {
    lines.forEach((line) => this.add(line)); // the arrow borrows addAll's this
  },
  label() {
    return `cart ${this.name}: ${this.totalMinor}`; // method shorthand, own this
  },
};

cart.addAll([
  { sku: "MUG", quantity: 2, unitPriceMinor: 1200 },
  { sku: "TEA", quantity: 1, unitPriceMinor: 450 },
]);
console.log(cart.label());
