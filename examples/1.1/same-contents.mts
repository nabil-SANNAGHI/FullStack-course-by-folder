// file: examples/1.1/same-contents.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
}

const cart: Line[] = [{ sku: "MUG-01", quantity: 1 }];
const incoming: Line = { sku: "MUG-01", quantity: 1 }; // parsed from a request

// Broken: asks "is it the same object?", not "is it the same line?"
console.log("includes:", cart.includes(incoming));
console.log("===:", cart[0] === incoming, cart[0], incoming);

// Fix: compare the field that defines equality for a line.
console.log("by sku:", cart.some((line) => line.sku === incoming.sku));
