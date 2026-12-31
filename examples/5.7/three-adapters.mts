// file: examples/5.7/three-adapters.mts
// Three plain functions that return the port. No decorator, no Nest import: a test
// builds one with a call. The SQLite one is a stand-in (Section 5.7.5 writes the real
// one); the "file" one keeps its rows in a key-value store handed in by the module.
import { Readable } from "node:stream";
import type { DatabaseSync } from "node:sqlite";
import { tenantOf } from "./order-cut.mts";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository, Positioned } from "./order-repository.mts";

export interface KeyValueStore {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  keys(): string[];
}

const page = (all: Positioned[], after: number, limit: number) => {
  const rest = all.filter((e) => e.position > after);
  return { items: rest.slice(0, limit), more: rest.length > limit };
};

export function createMemoryAdapter(): OrderRepository {
  const byTenant = new Map<string, Map<string, SupplierOrder>>();
  const mine = (): Map<string, SupplierOrder> => {
    const found = byTenant.get(tenantOf()) ?? new Map<string, SupplierOrder>();
    byTenant.set(tenantOf(), found);
    return found;
  };
  const all = (): Positioned[] =>
    [...mine().values()].map((order, i) => ({ position: i + 1, order }));
  return {
    get: async (ref) => mine().get(ref),
    put: async (order) => void mine().set(order.ref, order),
    putAll: async (orders) => void orders.forEach((o) => mine().set(o.ref, o)),
    list: async (after, limit) => page(all(), after, limit),
    exportLines: () => Readable.from(all().map((e) => `${JSON.stringify(e.order)}\n`)),
  };
}

export function createFileAdapter(store: KeyValueStore): OrderRepository {
  const prefix = (): string => `${tenantOf()}:`;
  const all = (): Positioned[] =>
    store.keys().filter((k) => k.startsWith(prefix()))
      .map((k, i) => ({ position: i + 1, order: JSON.parse(store.get(k) ?? "") }));
  const put = async (order: SupplierOrder): Promise<void> =>
    store.set(`${prefix()}${order.ref}`, JSON.stringify(order));
  return {
    get: async (ref) => {
      const row = store.get(`${prefix()}${ref}`);
      return row === undefined ? undefined : (JSON.parse(row) as SupplierOrder);
    },
    put,
    putAll: async (orders) => {
      for (const o of orders) await put(o);
    },
    list: async (after, limit) => page(all(), after, limit),
    exportLines: () => Readable.from(all().map((e) => `${JSON.stringify(e.order)}\n`)),
  };
}

export function createSqliteAdapter(db: DatabaseSync): OrderRepository {
  db.exec(`CREATE TABLE IF NOT EXISTS orders (
    tenant TEXT NOT NULL, ref TEXT NOT NULL, body TEXT NOT NULL,
    PRIMARY KEY (tenant, ref))`);
  const upsert = db.prepare(`INSERT INTO orders (tenant, ref, body) VALUES (?, ?, ?)
    ON CONFLICT (tenant, ref) DO UPDATE SET body = excluded.body`);
  const one = db.prepare("SELECT body FROM orders WHERE tenant = ? AND ref = ?");
  const rows = db.prepare(`SELECT rowid AS position, body FROM orders
    WHERE tenant = ? AND rowid > ? ORDER BY rowid LIMIT ?`);
  const put = (o: SupplierOrder): void =>
    void upsert.run(tenantOf(), o.ref, JSON.stringify(o));
  const read = (after: number, limit: number): Positioned[] =>
    rows.all(tenantOf(), after, limit).map((r) => ({
      position: Number(r["position"]),
      order: JSON.parse(String(r["body"])) as SupplierOrder,
    }));
  return {
    get: async (ref) => {
      const row = one.get(tenantOf(), ref);
      if (row === undefined) return undefined;
      return JSON.parse(String(row["body"])) as SupplierOrder;
    },
    put: async (order) => put(order),
    putAll: async (orders) => {
      db.exec("BEGIN");
      try {
        orders.forEach(put);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    list: async (after, limit) => {
      const items = read(after, limit + 1);
      return { items: items.slice(0, limit), more: items.length > limit };
    },
    exportLines: () =>
      Readable.from(read(0, 1_000_000).map((e) => `${JSON.stringify(e.order)}\n`)),
  };
}
