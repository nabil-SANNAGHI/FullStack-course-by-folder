// file: acme-orders/api-nest/src/data/sqlite-adapter.mts
// The SQL adapter on node:sqlite (SQL itself is Chapter 6.2). One connection, every
// value bound as a parameter, the tenant in every WHERE, no identifier built from input.
// The mapper of order-rows.mts is the only code that knows the columns, and `guarded`
// turns a driver's error into an AppError (Section 5.7.9).
import { Readable } from "node:stream";
import type { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "acme-orders";
import { line, validated } from "./order-lines.mts";
import type { OrderRepository, TenantSource } from "./order-repository.mts";
import { SCHEMA, toHead, toLineRows, toOrder } from "./order-rows.mts";
import type { Row } from "./order-rows.mts";
import { guarded, toDataError } from "./sqlite-errors.mts";

export interface SqliteAdapterOptions {
  readonly db: DatabaseSync;
  readonly tenant: TenantSource; // throws when no tenant is resolved: fail closed
}

const COLUMNS = "seq, ref, supplier_tenant, currency"; // a constant, never input

export function createSqliteAdapter(options: SqliteAdapterOptions): OrderRepository {
  const { db, tenant } = options;
  guarded(() => db.exec(SCHEMA));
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
  const linesOf = db.prepare(`SELECT line_no, sku, quantity, unit_price FROM order_lines
    WHERE order_seq = ?`);
  const read = (head: Row): SupplierOrder =>
    toOrder(head, linesOf.all(Number(head["seq"])));

  // One synchronous BEGIN ... COMMIT: no other request can run inside it (Section 5.7.8).
  function write(id: string, orders: readonly SupplierOrder[]): void {
    db.exec("BEGIN");
    try {
      for (const order of orders) {
        const saved = upsert.get(id, ...toHead(order)) as Row;
        const seq = Number(saved["seq"]);
        dropLines.run(seq);
        for (const l of toLineRows(order)) {
          addLine.run(seq, Number(l["line_no"]), String(l["sku"]),
            Number(l["quantity"]), String(l["unit_price"]));
        }
      }
      db.exec("COMMIT");
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK"); // the engine may have rolled back
      throw error;
    }
  }
  const putAll = async (input: readonly SupplierOrder[]): Promise<void> => {
    const id = tenant();
    const orders = validated(input);
    guarded(() => write(id, orders));
  };

  return {
    async get(ref) {
      const id = tenant();
      return guarded(() => {
        const head = byRef.get(id, ref);
        return head === undefined ? undefined : read(head);
      });
    },
    put: (order) => putAll([order]),
    putAll,
    async list(afterPosition, limit) {
      const id = tenant();
      return guarded(() => {
        const rows = after.all(id, afterPosition, limit + 1);
        const items = rows.slice(0, limit)
          .map((head) => ({ position: Number(head["seq"]), order: read(head) }));
        return { items, more: rows.length > limit };
      });
    },
    exportLines() {
      const id = tenant(); // read now: the stream is read later
      const rows = guarded(() =>
        db.prepare(`SELECT ${COLUMNS} FROM orders WHERE tenant = ? ORDER BY seq`));
      return Readable.from(function* () {
        try {
          for (const head of rows.iterate(id)) yield line(read(head));
        } catch (error) {
          throw toDataError(error);
        }
      }());
    },
  };
}
