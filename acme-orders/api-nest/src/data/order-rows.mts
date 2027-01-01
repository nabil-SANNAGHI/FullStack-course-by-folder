// file: acme-orders/api-nest/src/data/order-rows.mts
// The data mapper of the SQL adapter (Section 5.7.7): the one place that knows the column
// names. An order is one row of `orders` and one row of `order_lines` per line. The
// functions are pure, so a test calls them with plain values. SQL is Chapter 6.2.
import type { SupplierOrder } from "acme-orders";

// STRICT tables refuse a value of the wrong declared type. `seq` is the position: it
// grows with each new order, and an update keeps it.
export const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant TEXT NOT NULL,
    ref TEXT NOT NULL CHECK (length(ref) BETWEEN 1 AND 64),
    supplier_tenant TEXT NOT NULL,
    currency TEXT NOT NULL,
    UNIQUE (tenant, ref)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS order_lines (
    order_seq INTEGER NOT NULL REFERENCES orders (seq),
    line_no INTEGER NOT NULL,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price TEXT NOT NULL,
    PRIMARY KEY (order_seq, line_no)
  ) STRICT;`;

export type Row = Record<string, unknown>; // a null-prototype object from node:sqlite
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
