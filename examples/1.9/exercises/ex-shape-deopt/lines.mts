// file: examples/1.9/exercises/ex-shape-deopt/lines.mts
// Starter for the exercise "Challenge: one shape" (Section 1.9.9). Copy this
// folder to examples/1.9/solutions/ex-shape-deopt/ and fix lines.mts there.
export interface LineRow {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number; // integer minor units (Section 1.4.5)
  readonly discountMinor: number; // 0 when the row has no discount
}

export interface Line {
  readonly sku: string;
  readonly quantity: number;
  readonly unitMinor: number;
  discountMinor?: number; // ?: only discounted lines have it
}

// Bug: discountMinor is added only when a row has one, so a discounted line moves to
// another hidden class (Section 1.9.5) and lineTotal sees two shapes.
export function buildLine(row: LineRow): Line {
  const line: Line = { sku: row.sku, quantity: row.quantity, unitMinor: row.unitMinor };
  if (row.discountMinor > 0) line.discountMinor = row.discountMinor;
  return line;
}

export function lineTotal(line: Line): number {
  // ??: 0 when the property is missing (undefined)
  return line.quantity * line.unitMinor - (line.discountMinor ?? 0);
}
