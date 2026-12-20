// file: examples/4.1/trace-tiers.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number;
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor;
}

let sum = 0;
for (let i = 0; i < 300_000; i += 1) {
  sum += lineTotal({ sku: `S-${i}`, quantity: 2, unitMinor: 5 });
}
console.log("sum:", sum);
