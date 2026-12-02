// file: examples/1.1/solutions/ex-copy-cart.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
}

interface Cart {
  readonly id: string;
  readonly lines: Line[];
}

// Broken: the spread copies the outer object; `lines` still refers to the one array.
function duplicateBroken(cart: Cart, id: string): Cart {
  return { ...cart, id };
}

// Fixed: a new array for the level the copy changes. The Line objects stay shared,
// which is safe because their properties are readonly and nothing mutates them.
function duplicate(cart: Cart, id: string): Cart {
  return { ...cart, id, lines: [...cart.lines] };
}

const first: Cart = { id: "C-1", lines: [{ sku: "MUG", quantity: 1 }] };
const firstCopy = duplicateBroken(first, "C-2");
firstCopy.lines.push({ sku: "TEA", quantity: 2 });
console.log("broken:", first.lines.length, firstCopy.lines.length);

const second: Cart = { id: "C-3", lines: [{ sku: "MUG", quantity: 1 }] };
const secondCopy = duplicate(second, "C-4");
console.log("before:", second.lines.length, secondCopy.lines.length);
secondCopy.lines.push({ sku: "TEA", quantity: 2 });
console.log("after:", second.lines.length, secondCopy.lines.length);
console.log("same array:", second.lines === secondCopy.lines);
