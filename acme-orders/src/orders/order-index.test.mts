// file: acme-orders/src/orders/order-index.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { OrderIndex } from "./order-index.mts";
import { Order } from "./order.mts";

// A: tenant acme, B: tenant bolt
const ids = ["A-1", "B-1", "A-2", "A-3", "B-2"].map(orderId);

function fiveDrafts(): OrderIndex {
  const index = new OrderIndex();
  for (const id of ids) {
    const tenant = tenantId(id.startsWith("A") ? "acme" : "bolt");
    const order = new Order(id, tenant, "USD");
    // a line, so that it can place
    order.addLine({ sku: sku("MUG"), quantity: 1, unitPriceMinor: 2000 });
    index.add(order);
  }
  return index;
}

const idsOf = (orders: Iterable<Order>): string[] => [...orders].map((o) => o.id);

test("size, lookup by id, and a duplicate id is refused", () => {
  const index = fiveDrafts();
  assert.equal(index.size, 5);
  assert.equal(index.get(orderId("A-2"))?.tenantId, "acme");
  assert.equal(index.get(orderId("Z-9")), undefined);
  const again = new Order(orderId("A-1"), tenantId("acme"), "USD");
  assert.throws(() => index.add(again), RangeError);
  assert.equal(index.size, 5);
});

test("a placed order is filed under placed only after refresh", () => {
  const index = fiveDrafts();
  index.get(orderId("A-2"))?.place();
  assert.deepEqual(idsOf(index.withStatus("placed")), []); // the index did not see it
  index.refresh(orderId("A-2"));
  assert.deepEqual(idsOf(index.withStatus("placed")), ["A-2"]);
  assert.deepEqual([...index.countByStatus()], [["draft", 4], ["placed", 1]]);
  assert.throws(() => index.refresh(orderId("Z-9")), RangeError);
});

test("byTenant groups in insertion order", () => {
  const groups = fiveDrafts().byTenant();
  assert.deepEqual([...groups.keys()], ["acme", "bolt"]);
  assert.deepEqual(idsOf(groups.get(tenantId("bolt")) ?? []), ["B-1", "B-2"]);
});

test("reconcile finds unknown shipped ids and placed orders not shipped", () => {
  const index = fiveDrafts();
  for (const id of [orderId("A-1"), orderId("A-2")]) {
    index.get(id)?.place();
    index.refresh(id);
  }
  const shipped = new Set([orderId("A-1"), orderId("Z-9")]);
  const { unknown, notShipped } = index.reconcile(shipped);
  assert.deepEqual([...unknown], ["Z-9"]);
  assert.deepEqual([...notShipped], ["A-2"]);
});

test("the index can be looped twice: each loop gets a new generator", () => {
  const index = fiveDrafts();
  assert.deepEqual(idsOf(index), ids);
  assert.deepEqual(idsOf(index), ids);
});
