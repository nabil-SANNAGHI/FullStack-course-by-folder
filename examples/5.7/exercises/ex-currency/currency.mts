// file: examples/5.7/exercises/ex-currency/currency.mts
// Exercise: a currency rule in the table, mapped at the adapter (Sections 5.7.7, 5.7.9).
import type { DatabaseSync } from "node:sqlite";

// 1. SCHEMA is a copy of the one in order-rows.mts. Add a CHECK so that `currency` must
//    be exactly three capital letters. (The domain refuses a bad currency first; the
//    CHECK is the second wall, for a write that skipped the domain.) The check creates
//    the tables from YOUR schema before the adapter opens: `IF NOT EXISTS` then leaves
//    them alone.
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

// 2. A raw write of one order head, as a script that skipped the domain would make it.
//    Map the engine's failure as the adapter does (`guarded`, Section 5.7.9): the caller
//    gets an AppError INVALID_INPUT with fixed text, and the driver's error is its
//    `cause`.
export function insertHead(db: DatabaseSync, currency: string): void {
  db.prepare(`INSERT INTO orders (tenant, ref, supplier_tenant, currency)
    VALUES ('t-a', 'PO-1', 't1', ?)`).run(currency);
}
