// file: examples/1.3/shared-state-proto.mts
interface Cart {
  lines: string[];
  add(this: Cart, sku: string): void;
}

// Bug: the lines array lives on the shared prototype.
const cartProto: Cart = {
  lines: [],
  add(this: Cart, sku: string): void {
    this.lines.push(sku); // reads lines (found on the prototype), then mutates it
  },
};
const first: Cart = Object.create(cartProto);
const second: Cart = Object.create(cartProto);
first.add("MUG");
console.log("symptom:", second.lines);
console.log("diagnosis:", Object.hasOwn(second, "lines"));

// Fix: only methods on the prototype; a factory gives each cart its own array.
const cartMethods = {
  add(this: Cart, sku: string): void {
    this.lines.push(sku);
  },
};
function createCart(): Cart {
  const cart: Cart = Object.create(cartMethods);
  cart.lines = [];
  return cart;
}
const third = createCart();
const fourth = createCart();
third.add("MUG");
console.log("fixed:", third.lines, fourth.lines);
