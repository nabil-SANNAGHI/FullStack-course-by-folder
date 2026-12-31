// file: examples/5.7/solutions/ex-currency/currency.mts
// Solution of examples/5.7/exercises/ex-currency/currency.mts.
import type { DatabaseSync } from "node:sqlite";
import {
  guarded,
} from "../../../../acme-orders/api-nest/src/data/sqlite-errors.mts";

// GLOB is case-sensitive and `[A-Z]` is one capital letter: exactly three of them.
export const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant TEXT NOT NULL,
    ref TEXT NOT NULL CHECK (length(ref) BETWEEN 1 AND 64),
    supplier_tenant TEXT NOT NULL,
    currency TEXT NOT NULL CHECK (currency GLOB '[A-Z][A-Z][A-Z]'),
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

export function insertHead(db: DatabaseSync, currency: string): void {
  guarded(() => db.prepare(`INSERT INTO orders
    (tenant, ref, supplier_tenant, currency) VALUES ('t-a', 'PO-1', 't1', ?)`)
    .run(currency));
}
