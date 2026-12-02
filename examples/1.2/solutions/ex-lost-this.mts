// file: examples/1.2/solutions/ex-lost-this.mts
// Starts from examples/1.2/exercises/ex-lost-this.mts.
// Prices are integer amounts in cents (minor units: Chapter 1.4).
interface Cart {
  totalMinor: number;
  add(this: Cart, priceMinor: number): void;
  addAll(this: Cart, pricesMinor: readonly number[]): void;
}

// Builds the cart with one of the two fixes, so both can run side by side.
function createCart(fix: "arrow" | "bind"): Cart {
  return {
    totalMinor: 0,
    add(priceMinor) {
      this.totalMinor += priceMinor;
    },
    addAll(pricesMinor) {
      if (fix === "arrow") {
        // The arrow has no `this` of its own: it uses addAll's `this`, the cart.
        pricesMinor.forEach((priceMinor) => this.add(priceMinor));
      } else {
        // bind returns a new function that calls add with `this` fixed to the cart.
        pricesMinor.forEach(this.add.bind(this));
      }
    },
  };
}

for (const fix of ["arrow", "bind"] as const) {
  const cart = createCart(fix);
  cart.addAll([1200, 800]);
  console.log(`${fix}: total ${cart.totalMinor}`);
}
