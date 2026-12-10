// file: examples/1.10/clinic-truthiness.mts
interface Line {
  readonly sku: string;
  readonly discountMinor?: number; // absent, or an amount in cents
}

function describeBroken(line: Line): string {
  if (!line.discountMinor) return `${line.sku}: no discount field`;
  return `${line.sku}: discount ${line.discountMinor}`;
}

function describe(line: Line): string {
  if (line.discountMinor === undefined) return `${line.sku}: no discount field`;
  return `${line.sku}: discount ${line.discountMinor}`;
}

const lines: Line[] = [{ sku: "MUG" }, { sku: "PEN", discountMinor: 0 }];
console.log(lines.map(describeBroken));
console.log(lines.map(describe));
