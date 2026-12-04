// file: examples/1.9/deopt-shape.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number;
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor;
}

// Code path 1: the catalog import writes sku, quantity, unitMinor.
function fromCatalog(i: number): Line {
  return { sku: `S-${i}`, quantity: 2, unitMinor: 5 };
}

// Code path 2: a later refactor writes the same properties in another order.
function fromCart(i: number): Line {
  return { unitMinor: 5, quantity: 2, sku: `C-${i}` };
}

let sum = 0;
for (let i = 0; i < 300_000; i += 1) sum += lineTotal(fromCatalog(i));
sum += lineTotal(fromCart(0)); // same type for TypeScript, another shape for V8
console.log("sum:", sum);
