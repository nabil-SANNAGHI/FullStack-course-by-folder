// file: acme-orders/src/orders/order-events.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { announce, createOrderEvents, keepIndexFresh } from "./order-events.mts";
import { OrderIndex } from "./order-index.mts";
import { Order } from "./order.mts";

function draftOrder(): Order {
  const order = new Order(orderId("A-1001"), tenantId("acme"), "USD");
  order.addLine({ sku: sku("MUG"), quantity: 1, unitPriceMinor: 2000 });
  return order;
}

test("announce emits the order's state under its event name", () => {
  const bus = createOrderEvents();
  const order = draftOrder();
  const seen: string[] = [];
  bus.on("order.placed", (state) => seen.push(`${state.status}:${state.id}`));
  assert.equal(announce(bus, order), 0); // a draft: nobody listens to "order.draft"
  order.place();
  assert.equal(announce(bus, order), 1);
  assert.deepEqual(seen, ["placed:A-1001"]);
});

test("keepIndexFresh refreshes the index after place and ship", () => {
  const bus = createOrderEvents();
  const index = new OrderIndex();
  const order = draftOrder();
  index.add(order);
  keepIndexFresh(bus, index);
  order.place();
  announce(bus, order);
  assert.deepEqual([...index.withStatus("placed")], [order]);
  order.ship("TRK-1");
  announce(bus, order);
  assert.deepEqual([...index.withStatus("shipped")], [order]);
  assert.deepEqual([...index.withStatus("placed")], []);
});

test("keepIndexFresh refreshes the index after cancel", () => {
  const bus = createOrderEvents();
  const index = new OrderIndex();
  const order = draftOrder();
  index.add(order);
  keepIndexFresh(bus, index);
  order.cancel("late");
  announce(bus, order);
  assert.deepEqual([...index.withStatus("cancelled")], [order]);
  assert.deepEqual([...index.withStatus("draft")], []);
});

test("the function keepIndexFresh returns stops the refreshing", () => {
  const bus = createOrderEvents();
  const index = new OrderIndex();
  const order = draftOrder();
  index.add(order);
  const stop = keepIndexFresh(bus, index);
  stop();
  order.place();
  assert.equal(announce(bus, order), 0);
  assert.deepEqual([...index.withStatus("placed")], []); // the index was not told
});
