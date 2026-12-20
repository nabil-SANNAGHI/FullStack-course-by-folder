// file: examples/4.1/solutions/ex-tiers/tiers.mts
interface Line {
  readonly quantity: number;
  readonly unitMinor: number;
  readonly discountMinor?: number;
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor - (line.discountMinor ?? 0);
}

// One factory: all lines get the same three properties, in the same order.
function makeLine(quantity: number, unitMinor: number, discountMinor = 0): Line {
  return { quantity, unitMinor, discountMinor };
}

let sum = 0;
for (let i = 0; i < 300_000; i += 1) {
  sum += lineTotal(makeLine(2, 5));
}
for (let i = 0; i < 1_000; i += 1) {
  sum += lineTotal(makeLine(2, 5, 1));
}
console.log("sum:", sum);
