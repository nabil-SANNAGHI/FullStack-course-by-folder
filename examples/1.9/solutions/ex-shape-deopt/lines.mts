// file: examples/1.9/solutions/ex-shape-deopt/lines.mts
// Solution to "Challenge: one shape" (Section 1.9.9), from the starter
// examples/1.9/exercises/ex-shape-deopt/.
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
  readonly discountMinor: number; // required: 0 means no discount
}

// Fix: one object literal with every property, always in the same order, so every
// line has the same hidden class (Section 1.9.5) and lineTotal sees one shape.
export function buildLine(row: LineRow): Line {
  return {
    sku: row.sku,
    quantity: row.quantity,
    unitMinor: row.unitMinor,
    discountMinor: row.discountMinor,
  };
}

export function lineTotal(line: Line): number {
  return line.quantity * line.unitMinor - line.discountMinor;
}
