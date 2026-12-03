// file: examples/1.9/deopt-shape-fixed.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number;
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor;
}

// The fix: one factory builds every line, so every line gets the same shape.
function makeLine(sku: string, quantity: number, unitMinor: number): Line {
  return { sku, quantity, unitMinor };
}

const fromCatalog = (i: number): Line => makeLine(`S-${i}`, 2, 5);
const fromCart = (i: number): Line => makeLine(`C-${i}`, 2, 5);

let sum = 0;
for (let i = 0; i < 300_000; i += 1) sum += lineTotal(fromCatalog(i));
sum += lineTotal(fromCart(0));
console.log("sum:", sum);
