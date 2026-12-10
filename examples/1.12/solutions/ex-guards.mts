// file: examples/1.12/solutions/ex-guards.mts
// Solution of Independent 1 (Section 1.12.15). Silent: the test file prints nothing.
export type Line = { sku: string; quantity: number };
export type OrderRow = { id: string; lines: Line[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isLine(value: unknown): value is Line {
  return (
    isRecord(value) &&
    typeof value.sku === "string" &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity)
  );
}

export function isOrderRow(value: unknown): value is OrderRow {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    Array.isArray(value.lines) &&
    value.lines.every(isLine)
  );
}

export function assertOrderRow(value: unknown): asserts value is OrderRow {
  if (!isOrderRow(value)) throw new TypeError("not an order row");
}
