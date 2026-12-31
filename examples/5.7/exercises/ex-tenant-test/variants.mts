// file: examples/5.7/exercises/ex-tenant-test/variants.mts
// Given (Section 5.7.14): the SQL adapter and four faulty ones, each a copy of one read
// path with the tenant part of the WHERE changed. `Make` builds an adapter over a fresh
// `:memory:` database that asks `tenant()` whose data a call is for.
import { Readable } from "node:stream";
import { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import { line } from "../../../../acme-orders/api-nest/src/data/order-lines.mts";
import type {
  OrderRepository, TenantSource,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";
import { toOrder } from "../../../../acme-orders/api-nest/src/data/order-rows.mts";
import type { Row } from "../../../../acme-orders/api-nest/src/data/order-rows.mts";
import {
  createSqliteAdapter,
} from "../../../../acme-orders/api-nest/src/data/sqlite-adapter.mts";

export type Make = (tenant: TenantSource) => OrderRepository;

const COLUMNS = "seq, ref, supplier_tenant, currency";

// The adapter and the database it works on, so a variant can read around it.
function open(tenant: TenantSource) {
  const db = new DatabaseSync(":memory:");
  const real = createSqliteAdapter({ db, tenant });
  const linesOf = db.prepare(`SELECT line_no, sku, quantity, unit_price FROM order_lines
    WHERE order_seq = ?`);
  const read = (head: Row): SupplierOrder =>
    toOrder(head, linesOf.all(Number(head["seq"])));
  return { db, real, read };
}

export const correct: Make = (tenant) => createSqliteAdapter({
  db: new DatabaseSync(":memory:"), tenant,
});

// get: `WHERE ref = ?`, the tenant forgotten.
export const leakyGet: Make = (tenant) => {
  const { db, real, read } = open(tenant);
  const byRef = db.prepare(`SELECT ${COLUMNS} FROM orders WHERE ref = ?`);
  return {
    ...real,
    async get(ref) {
      tenant();
      const head = byRef.get(ref);
      return head === undefined ? undefined : read(head);
    },
  };
};

// list: `WHERE seq > ?`, the tenant forgotten.
export const leakyList: Make = (tenant) => {
  const { db, real, read } = open(tenant);
  const after = db.prepare(`SELECT ${COLUMNS} FROM orders WHERE seq > ?
    ORDER BY seq LIMIT ?`);
  return {
    ...real,
    async list(afterPosition, limit) {
      tenant();
      const rows = after.all(afterPosition, limit + 1);
      const items = rows.slice(0, limit)
        .map((head) => ({ position: Number(head["seq"]), order: read(head) }));
      return { items, more: rows.length > limit };
    },
  };
};

// exportLines: every tenant's rows.
export const leakyExport: Make = (tenant) => {
  const { db, real, read } = open(tenant);
  const all = db.prepare(`SELECT ${COLUMNS} FROM orders ORDER BY seq`);
  return {
    ...real,
    exportLines() {
      tenant();
      return Readable.from(all.all().map((head) => line(read(head))));
    },
  };
};

// list: `tenant LIKE ? || '%'`, so "t-a" also reads the rows of "t-ab".
export const prefixList: Make = (tenant) => {
  const { db, real, read } = open(tenant);
  const after = db.prepare(`SELECT ${COLUMNS} FROM orders
    WHERE tenant LIKE ? || '%' AND seq > ? ORDER BY seq LIMIT ?`);
  return {
    ...real,
    async list(afterPosition, limit) {
      const rows = after.all(tenant(), afterPosition, limit + 1);
      const items = rows.slice(0, limit)
        .map((head) => ({ position: Number(head["seq"]), order: read(head) }));
      return { items, more: rows.length > limit };
    },
  };
};

export const variants: Record<string, Make> = {
  leakyGet, leakyList, leakyExport, prefixList,
};
