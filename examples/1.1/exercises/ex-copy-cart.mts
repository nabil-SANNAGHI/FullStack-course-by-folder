// Starter for the exercise "Guided: copy a cart" (Section 1.1.10). Copy this file to
// examples/1.1/solutions/ex-copy-cart.mts and fix duplicate() there.
interface Line {
  readonly sku: string;
  readonly quantity: number;
}

interface Cart {
  readonly id: string;
  readonly lines: Line[];
}

// Bug: the copy shares the original's `lines` array.
function duplicate(cart: Cart, id: string): Cart {
  return { ...cart, id };
}

const cart: Cart = { id: "C-1", lines: [{ sku: "MUG", quantity: 1 }] };
const copy = duplicate(cart, "C-2");
console.log("before:", cart.lines.length, copy.lines.length);
copy.lines.push({ sku: "TEA", quantity: 2 });
console.log("after:", cart.lines.length, copy.lines.length); // the original grew too
