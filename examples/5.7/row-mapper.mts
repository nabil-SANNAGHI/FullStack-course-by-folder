// file: examples/5.7/row-mapper.mts
// The data mapper of the SQL adapter: the one place that knows column names.
// Pure functions, no database call; a test passes plain values.
import type { SupplierOrder } from "./order-cut.mts";

export type Row = Record<string, unknown>;
export class MapperError extends Error {}

export const toHead = (o: SupplierOrder): readonly [string, string, string] =>
  [o.ref, o.tenantId, o.currency]; // ref, supplier_tenant, currency

export const toLineRows = (o: SupplierOrder): Row[] =>
  o.lines.map((l, i) => ({
    line_no: i + 1, sku: l.sku, quantity: l.quantity, unit_price: l.unitPrice,
  }));

export function toOrder(head: Row, lineRows: readonly Row[]): SupplierOrder {
  const sorted = [...lineRows]
    .sort((a, b) => Number(a["line_no"]) - Number(b["line_no"]));
  sorted.forEach((l, i) => {
    if (Number(l["line_no"]) !== i + 1) {
      throw new MapperError(`order ${String(head["ref"])}: no line ${i + 1}`);
    }
  });
  return {
    ref: String(head["ref"]),
    tenantId: String(head["supplier_tenant"]),
    currency: String(head["currency"]),
    lines: sorted.map((l) => ({
      sku: String(l["sku"]),
      quantity: Number(l["quantity"]),
      unitPrice: String(l["unit_price"]),
    })),
  };
}
