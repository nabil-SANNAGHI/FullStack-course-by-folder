// file: examples/1.2/broken/detached-this.mts
interface Cart {
  readonly lines: readonly string[];
  count(this: Cart): number;
}

const cart: Cart = {
  lines: ["MUG", "TEA"],
  count() {
    return this.lines.length;
  },
};

const count = cart.count; // bug: the method is detached from cart
try {
  console.log(count());
} catch (error) {
  console.log(String(error));
}
