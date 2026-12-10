// file: acme-orders/src/orders/total-cache.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { queryObjects } from "node:v8";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { Order } from "./order.mts";
import { createPricer } from "./pricing.mts";
import type { Pricer } from "./pricing.mts";
import { TotalCache } from "./total-cache.mts";

const pricer: Pricer = createPricer(
  { currency: "EUR", promotions: [], shippingMinor: 0, freeShippingFromMinor: 0 },
  { now: () => 0, log: () => {} }, // a fixed clock and a silent log
);

function placedOrder(id: string): Order {
  const order = new Order(orderId(id), tenantId("acme"), "EUR");
  order.addLine({ sku: sku("PEN"), quantity: 5, unitPriceMinor: 100 });
  order.place();
  return order;
}

test("a placed order is priced once; a draft on every read", () => {
  const cache = new TotalCache(pricer);
  const order = new Order(orderId("A-1"), tenantId("acme"), "EUR");
  order.addLine({ sku: sku("PEN"), quantity: 5, unitPriceMinor: 100 });
  cache.quoteFor(order); // draft: computed, not cached
  order.place();
  const first = cache.quoteFor(order); // placed: computed and cached
  const second = cache.quoteFor(order); // cached
  assert.equal(first, second);
  assert.equal(first.total.amountMinor, 500);
  assert.equal(cache.computed, 2);
  cache.quoteFor(new Order(orderId("A-2"), tenantId("acme"), "EUR")); // a draft
  cache.quoteFor(new Order(orderId("A-2"), tenantId("acme"), "EUR"));
  assert.equal(cache.computed, 4);
});

test("a cancelled order is cached too: its lines cannot change", () => {
  const cache = new TotalCache(pricer);
  const order = placedOrder("A-1");
  order.cancel();
  cache.quoteFor(order);
  cache.quoteFor(order);
  assert.equal(cache.computed, 1);
});

// queryObjects(Order, { format: "count" }) runs a full collection, then counts the
// live Order objects (Section 1.9.3). The orders exist only inside this function.
function quoteThousand(cache: TotalCache): number {
  const orders: Order[] = [];
  for (let i = 0; i < 1_000; i += 1) orders.push(placedOrder(`A-${i}`));
  for (const order of orders) cache.quoteFor(order);
  const whileHeld = queryObjects(Order, { format: "count" });
  assert.equal(orders.length, 1_000); // orders is used after the count: still held
  return whileHeld;
}

test("leak regression: cached orders are collected once nothing else holds them", () => {
  const cache = new TotalCache(pricer);
  const before = queryObjects(Order, { format: "count" });
  assert.equal(quoteThousand(cache) - before, 1_000);
  assert.equal(cache.computed, 1_000); // the cache is still alive here
  assert.equal(queryObjects(Order, { format: "count" }), before);
});
