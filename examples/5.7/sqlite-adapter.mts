// file: examples/5.7/sqlite-adapter.mts
// The SQL adapter on node:sqlite (SQL itself is Chapter 6.2). One connection, every
// value bound as a parameter, the tenant in every WHERE, no identifier built from input.
import { Readable } from "node:stream";
import type { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";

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

export interface SqliteAdapterOptions {
  readonly db: DatabaseSync;
  readonly tenant: () => string; // throws when no tenant is resolved: fail closed
}
type Row = Record<string, unknown>;
const COLUMNS = "seq, ref, supplier_tenant, currency"; // a constant, never input

export function createSqliteAdapter(options: SqliteAdapterOptions): OrderRepository {
  const { db, tenant } = options;
  db.exec(SCHEMA);
  const upsert = db.prepare(`INSERT INTO orders (tenant, ref, supplier_tenant, currency)
    VALUES (?, ?, ?, ?) ON CONFLICT (tenant, ref) DO UPDATE SET
    supplier_tenant = excluded.supplier_tenant, currency = excluded.currency
    RETURNING seq`);
  const dropLines = db.prepare("DELETE FROM order_lines WHERE order_seq = ?");
  const addLine = db.prepare(`INSERT INTO order_lines
    (order_seq, line_no, sku, quantity, unit_price) VALUES (?, ?, ?, ?, ?)`);
  const byRef = db.prepare(`SELECT ${COLUMNS} FROM orders WHERE tenant = ? AND ref = ?`);
  const after = db.prepare(`SELECT ${COLUMNS} FROM orders
    WHERE tenant = ? AND seq > ? ORDER BY seq LIMIT ?`);
  const linesOf = db.prepare(`SELECT sku, quantity, unit_price FROM order_lines
    WHERE order_seq = ? ORDER BY line_no`);

  // Section 5.7.7 takes this row-to-order translation apart.
  const read = (head: Row): SupplierOrder => ({
    ref: String(head["ref"]),
    tenantId: String(head["supplier_tenant"]),
    currency: String(head["currency"]),
    lines: linesOf.all(Number(head["seq"])).map((l) => ({
      sku: String(l["sku"]),
      quantity: Number(l["quantity"]),
      unitPrice: String(l["unit_price"]),
    })),
  });

  // One synchronous BEGIN ... COMMIT: no other request can run inside it (Section 5.7.8).
  function write(id: string, orders: readonly SupplierOrder[]): void {
    db.exec("BEGIN");
    try {
      for (const order of orders) {
        const saved = upsert.get(id, order.ref, order.tenantId, order.currency) as Row;
        const seq = Number(saved["seq"]);
        dropLines.run(seq);
        order.lines.forEach((l, i) =>
          addLine.run(seq, i + 1, l.sku, l.quantity, l.unitPrice));
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const putAll = async (orders: readonly SupplierOrder[]): Promise<void> =>
    write(tenant(), orders);

  return {
    async get(ref) {
      const head = byRef.get(tenant(), ref);
      return head === undefined ? undefined : read(head);
    },
    put: (order) => putAll([order]),
    putAll,
    async list(afterPosition, limit) {
      const rows = after.all(tenant(), afterPosition, limit + 1);
      const items = rows.slice(0, limit)
        .map((head) => ({ position: Number(head["seq"]), order: read(head) }));
      return { items, more: rows.length > limit };
    },
    exportLines() {
      const id = tenant(); // read now: the stream is read later
      const rows = db.prepare(
        `SELECT ${COLUMNS} FROM orders WHERE tenant = ? ORDER BY seq`);
      return Readable.from(function* () {
        for (const head of rows.iterate(id)) yield `${JSON.stringify(read(head))}\n`;
      }());
    },
  };
}
