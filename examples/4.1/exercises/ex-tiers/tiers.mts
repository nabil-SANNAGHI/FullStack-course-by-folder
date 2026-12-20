// file: examples/4.1/exercises/ex-tiers/tiers.mts
// Find why V8 abandons the optimized code of lineTotal, then fix the cause
// without changing the printed sum. Do not edit lineTotal's arithmetic.
interface Line {
  readonly quantity: number;
  readonly unitMinor: number;
  readonly discountMinor?: number;
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor - (line.discountMinor ?? 0);
}

let sum = 0;
for (let i = 0; i < 300_000; i += 1) {
  sum += lineTotal({ quantity: 2, unitMinor: 5 });
}
for (let i = 0; i < 1_000; i += 1) {
  sum += lineTotal({ quantity: 2, unitMinor: 5, discountMinor: 1 });
}
console.log("sum:", sum);
