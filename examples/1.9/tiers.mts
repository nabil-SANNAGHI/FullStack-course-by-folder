// file: examples/1.9/tiers.mts
interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number; // integer minor units (Section 1.4.5)
}

function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor;
}

// run() calls lineTotal in a loop; calling run often makes both functions "hot".
function run(lines: readonly Line[]): number {
  let sum = 0;
  for (const line of lines) sum += lineTotal(line);
  return sum;
}

const lines: Line[] = [];
for (let i = 0; i < 1_000; i += 1) {
  lines.push({ sku: `S-${i}`, quantity: 2, unitMinor: 5 });
}

let total = 0;
for (let call = 0; call < 2_000; call += 1) total = run(lines);
console.log("total:", total);
