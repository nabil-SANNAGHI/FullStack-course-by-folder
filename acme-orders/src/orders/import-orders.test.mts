// file: acme-orders/src/orders/import-orders.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { importOrders, supplierOrders } from "./import-orders.mts";
import type { Order } from "./order.mts";
import { createTenantOrderNumbers } from "./order-number.mts";
import { createSupplierFeed } from "./supplier-feed.mts";
import type { SupplierOrder } from "./supplier-feed.mts";

const rows: SupplierOrder[] = ["S-1", "S-2", "S-3", "S-4", "S-5"].map((ref) => ({
  ref,
  tenantId: "acme",
  currency: "USD",
  lines: [{ sku: "MUG", quantity: 2, unitPrice: "12.50" }],
}));

// Latency 0: these tests are about order and counts, not time.
const newFeed = () => createSupplierFeed(rows, { pageSize: 2, latencyMs: 0 });

test("pages are fetched only when pulled", async () => {
  const feed = newFeed();
  const taken: string[] = [];
  for await (const row of supplierOrders(feed)) {
    taken.push(row.ref);
    if (taken.length === 2) break;
  }
  assert.deepEqual(taken, ["S-1", "S-2"]);
  assert.equal(feed.requests, 1);
});

test("imports placed orders numbered in feed order, prices parsed", async () => {
  const saved: string[] = [];
  const orders = await importOrders(newFeed(), {
    concurrency: 2,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async (order: Order) => {
      saved.push(order.id);
    },
  });
  assert.deepEqual(
    orders.map((order) => order.id),
    ["A-1001", "A-1002", "A-1003", "A-1004", "A-1005"],
  );
  assert.equal(saved.length, 5);
  assert.equal(orders[0]?.status, "placed");
  assert.equal(orders[0]?.subtotalMinor, 2500); // 2 x "12.50"
});

test("a failed save rejects the import; later rows are not saved", async () => {
  const feed = newFeed();
  const saved: string[] = [];
  const result = importOrders(feed, {
    concurrency: 1,
    nextId: createTenantOrderNumbers(() => "A"),
    save: async (order: Order) => {
      saved.push(order.id);
      if (order.id === "A-1002") throw new Error("store down");
    },
  });
  await assert.rejects(result, { message: "store down" });
  assert.deepEqual(saved, ["A-1001", "A-1002"]);
  assert.equal(feed.requests, 2); // page 2 was fetched for the row that was dropped
});
