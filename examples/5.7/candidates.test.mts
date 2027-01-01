// file: examples/5.7/candidates.test.mts
// One candidate adapter per run, chosen by VARIANT, against the contract suite. A
// candidate that breaks a rule must fail a case; one that keeps the contract passes all
// nine. The two SQL candidates also take the adapter's own test, which is not in the
// contract (a 64-character ref limit is that adapter's rule, Section 5.7.5).
import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { createMemoryAdapter } from "./memory-adapter.mts";
import { makeOrder } from "./order-cut.mts";
import type { SupplierOrder } from "./order-cut.mts";
import { describeOrderRepository } from "./order-contract.mts";
import type { OrderRepository } from "./order-repository.mts";
import { SCHEMA, createSqliteAdapter } from "./sqlite-adapter.mts";

// A cache in front of get(): fast, and wrong when its key forgets the tenant.
function cached(inner: OrderRepository, key: (ref: string) => string): OrderRepository {
  const seen = new Map<string, SupplierOrder | undefined>();
  return {
    ...inner,
    async get(ref) {
      if (!seen.has(key(ref))) seen.set(key(ref), await inner.get(ref));
      return seen.get(key(ref));
    },
    async put(order) { seen.delete(key(order.ref)); return inner.put(order); },
    async putAll(orders) {
      for (const o of orders) seen.delete(key(o.ref));
      return inner.putAll(orders);
    },
  };
}

const variant = process.env["VARIANT"] ?? "";
const WIDE = variant === "wide-check";
// The skipped CREATE TABLE IF NOT EXISTS leaves this widened rule in place.
const openSqlite = (tenant: () => string) => {
  const db = new DatabaseSync(":memory:");
  if (WIDE) db.exec(SCHEMA.replace("AND 64", "AND 1000"));
  return { db, repo: createSqliteAdapter({ db, tenant }) };
};

if (variant === "cache-ref") {
  describeOrderRepository(variant, async (_t, tenant) =>
    cached(createMemoryAdapter({ tenant }), (ref) => ref));
} else if (variant === "cache-tenant-ref") {
  describeOrderRepository(variant, async (_t, tenant) =>
    cached(createMemoryAdapter({ tenant }), (ref) => `${tenant()}:${ref}`));
} else if (variant === "empty-list") {
  describeOrderRepository(variant, async (_t, tenant) => ({
    ...createMemoryAdapter({ tenant }),
    list: async () => ({ items: [], more: false }),
  }));
} else if (variant === "sqlite" || WIDE) {
  describeOrderRepository(variant, async (t, tenant) => {
    const { db, repo } = openSqlite(tenant);
    t.after(() => db.close());
    return repo;
  });
  test(`${variant}: the adapter's own rule, a 65-character ref is refused`, async (t) => {
    const { db, repo } = openSqlite(() => "t-a");
    t.after(() => db.close());
    await assert.rejects(repo.put(makeOrder("P".repeat(65))));
  });
} else {
  throw new Error(`unknown VARIANT ${variant}`);
}
