// Starter for the exercise "Guided: lost cart" (Section 1.2.10). Copy this file to
// examples/1.2/solutions/ex-lost-this.mts and fix it there.
// Prices are integer amounts in cents (minor units: Chapter 1.4).
interface Cart {
  totalMinor: number;
  add(this: Cart, priceMinor: number): void;
  addAll(this: Cart, pricesMinor: readonly number[]): void;
}

const cart: Cart = {
  totalMinor: 0,
  add(priceMinor) {
    this.totalMinor += priceMinor;
  },
  addAll(pricesMinor) {
    pricesMinor.forEach(this.add); // Bug: add is passed without its object
  },
};

try {
  cart.addAll([1200, 800]);
} catch (error) {
  console.log(String(error)); // try/catch: Section 1.2.3
}
console.log("total:", cart.totalMinor);
