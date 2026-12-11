// file: examples/3.7/idempotent/test/orders.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { POST } from "../app/api/orders/route";
import { makeStore, placeOrder } from "../src/api/orders";

const ana = { tenant: "acme", user: "ana" };
const body = { sku: "tea-01", quantity: 2 };

test("a missing or empty key gives 400", async () => {
  const reply = await placeOrder(makeStore(), ana, "", body);
  assert.equal(reply.status, 400);
});

test("the first call gives 201 and a replay gives 200 with the same order", async () => {
  const s = makeStore();
  const first = await placeOrder(s, ana, "k-1", body);
  const again = await placeOrder(s, ana, "k-1", { quantity: 2, sku: "tea-01" });
  assert.deepEqual([first.status, first.replayed], [201, false]);
  assert.deepEqual([again.status, again.replayed], [200, true]);
  assert.deepEqual(again.body, first.body);
  assert.equal(s.orders.length, 1);
});

test("the same key with another body gives 409 and no order", async () => {
  const s = makeStore();
  await placeOrder(s, ana, "k-1", body);
  const reply = await placeOrder(s, ana, "k-1", { sku: "tea-01", quantity: 3 });
  assert.equal(reply.status, 409);
  assert.equal(s.orders.length, 1);
});

test("a new key makes a new order", async () => {
  const s = makeStore();
  await placeOrder(s, ana, "k-1", body);
  await placeOrder(s, ana, "k-2", body);
  assert.equal(s.orders.length, 2);
});

test("keys are scoped per tenant and user", async () => {
  const s = makeStore();
  await placeOrder(s, ana, "k-1", body);
  await placeOrder(s, { tenant: "globex", user: "bo" }, "k-1", body);
  await placeOrder(s, { tenant: "acme", user: "cy" }, "k-1", body);
  assert.equal(s.orders.length, 3);
});

test("two overlapping calls with one key make one order", async () => {
  const s = makeStore();
  const both = await Promise.all([
    placeOrder(s, ana, "k-1", body),
    placeOrder(s, ana, "k-1", body),
  ]);
  assert.deepEqual(both.map((r) => r.status), [201, 200]);
  assert.deepEqual(both[0]?.body, both[1]?.body);
  assert.equal(s.orders.length, 1);
});

test("an invalid body does not claim the key", async () => {
  const s = makeStore();
  assert.equal((await placeOrder(s, ana, "k-1", { sku: "x" })).status, 400);
  assert.equal((await placeOrder(s, ana, "k-1", body)).status, 201);
});

test("a failed attempt releases the key", async () => {
  const s = makeStore();
  await assert.rejects(placeOrder(s, ana, "k-1", { sku: "down-00", quantity: 1 }));
  assert.equal(s.claims.size, 0);
});

test("the route sets idempotent-replayed on a replay only", async () => {
  const post = () =>
    POST(
      new NextRequest("http://t/api/orders", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { cookie: "session=tok-bo", "idempotency-key": "route-1" },
      }),
    );
  const first = await post();
  const again = await post();
  assert.equal(first.headers.get("idempotent-replayed"), null);
  assert.equal(again.headers.get("idempotent-replayed"), "true");
  assert.deepEqual([first.status, again.status], [201, 200]);
});
