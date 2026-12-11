import assert from "node:assert/strict";
import { test } from "node:test";
import { orderSchema, ordersOf, placeOrder, refusal } from "../src/api/orders";
import { makeStore } from "../src/orders/orderStore";
import { listProducts } from "../src/products/listProducts";
import type { Session } from "../src/shop/session";

const ana: Session = { user: "ana", tenant: "acme", role: "staff" };
const bo: Session = { user: "bo", tenant: "globex", role: "shopper" };
const body = { sku: "tea-01", quantity: 2 };
const place = (s = makeStore(), who = ana, key = "k-1", input: unknown = body) =>
  placeOrder(s, listProducts(), who, key, input);

test("no session is 401, a tenant cookie that disagrees is 403", () => {
  assert.equal(refusal(null, "acme"), 401);
  assert.equal(refusal(ana, "globex"), 403);
  assert.equal(refusal(ana, "public"), 403);
  assert.equal(refusal(ana, "acme"), null);
});

test("no key or a bad body is 400 and claims nothing", async () => {
  const s = makeStore();
  assert.equal((await place(s, ana, "")).status, 400);
  assert.equal((await place(s, ana, "k-1", { sku: "x" })).status, 400);
  assert.equal((await place(s, ana, "k-1", { sku: "nope-99", quantity: 1 })).status, 400);
  assert.equal(s.claims.size, 0);
  assert.equal(orderSchema.safeParse({ sku: "tea-01", quantity: "2" }).success, false);
});

test("201 with the total from the catalog price, then 200 on replay", async () => {
  const s = makeStore();
  const first = await place(s);
  const again = await place(s, ana, "k-1", { quantity: 2, sku: "tea-01" });
  assert.deepEqual([first.status, first.replayed], [201, false]);
  assert.deepEqual([again.status, again.replayed], [200, true]);
  assert.deepEqual(again.body, first.body);
  assert.deepEqual(first.body, {
    id: "o-1", tenant: "acme", user: "ana", sku: "tea-01", quantity: 2, totalCents: 900,
  });
  assert.equal(s.orders.length, 1);
});

test("the same key with another body is 409 and makes no order", async () => {
  const s = makeStore();
  await place(s);
  assert.equal((await place(s, ana, "k-1", { sku: "tea-01", quantity: 3 })).status, 409);
  assert.equal(s.orders.length, 1);
});

test("two overlapping calls with one key make one order", async () => {
  const s = makeStore();
  const both = await Promise.all([place(s), place(s)]);
  assert.deepEqual(both.map((reply) => reply.status), [201, 200]);
  assert.equal(s.orders.length, 1);
});

test("keys are scoped, and a caller lists only their own orders", async () => {
  const s = makeStore();
  await place(s, ana);
  await place(s, bo);
  await place(s, { ...ana, user: "cy" });
  assert.equal(s.orders.length, 3);
  assert.deepEqual(ordersOf(s, ana).map((order) => order.id), ["o-1"]);
  assert.deepEqual(ordersOf(s, bo).map((order) => order.id), ["o-2"]);
});

test("the orders handler reads cookies, so it cannot run outside a request", async () => {
  const { GET } = await import("../app/api/orders/route");
  await assert.rejects(GET(), /outside a request scope/);
});
