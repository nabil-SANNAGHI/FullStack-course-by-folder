// file: acme-orders/src/orders/order-index.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { OrderIndex } from "./order-index.mts";
import { Order } from "./order.mts";

const ids = ["A-1", "B-1", "A-2", "A-3", "B-2"]; // A: tenant acme, B: tenant bolt

function fiveDrafts(): OrderIndex {
  const index = new OrderIndex();
  for (const id of ids) {
    const order = new Order(id, id.startsWith("A") ? "acme" : "bolt", "USD");
    order.addLine({ sku: "MUG", quantity: 1, unitPriceMinor: 2000 }); // so it can place
    index.add(order);
  }
  return index;
}

const idsOf = (orders: Iterable<Order>): string[] => [...orders].map((o) => o.id);

test("size, lookup by id, and a duplicate id is refused", () => {
  const index = fiveDrafts();
  assert.equal(index.size, 5);
  assert.equal(index.get("A-2")?.tenantId, "acme");
  assert.equal(index.get("Z-9"), undefined);
  assert.throws(() => index.add(new Order("A-1", "acme", "USD")), RangeError);
  assert.equal(index.size, 5);
});

test("a placed order is filed under placed only after refresh", () => {
  const index = fiveDrafts();
  index.get("A-2")?.place();
  assert.deepEqual(idsOf(index.withStatus("placed")), []); // the index did not see it
  index.refresh("A-2");
  assert.deepEqual(idsOf(index.withStatus("placed")), ["A-2"]);
  assert.deepEqual([...index.countByStatus()], [["draft", 4], ["placed", 1]]);
  assert.throws(() => index.refresh("Z-9"), RangeError);
});

test("byTenant groups in insertion order", () => {
  const groups = fiveDrafts().byTenant();
  assert.deepEqual([...groups.keys()], ["acme", "bolt"]);
  assert.deepEqual(idsOf(groups.get("bolt") ?? []), ["B-1", "B-2"]);
});

test("reconcile finds unknown shipped ids and placed orders not shipped", () => {
  const index = fiveDrafts();
  for (const id of ["A-1", "A-2"]) {
    index.get(id)?.place();
    index.refresh(id);
  }
  const { unknown, notShipped } = index.reconcile(new Set(["A-1", "Z-9"]));
  assert.deepEqual([...unknown], ["Z-9"]);
  assert.deepEqual([...notShipped], ["A-2"]);
});

test("the index can be looped twice: each loop gets a new generator", () => {
  const index = fiveDrafts();
  assert.deepEqual(idsOf(index), ids);
  assert.deepEqual(idsOf(index), ids);
});
