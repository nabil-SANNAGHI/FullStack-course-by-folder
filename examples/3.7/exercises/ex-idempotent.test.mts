// file: examples/3.7/exercises/ex-idempotent.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-idempotent.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-idempotent.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { makeStore, placeOrder } = (await import(
  `${target}/ex-idempotent.mts`
)) as typeof import("./ex-idempotent.mts");

const tea = { sku: "tea-01", quantity: 2 };

test("a missing key gives 400 and no order", async () => {
  const store = makeStore();
  assert.equal((await placeOrder(store, "", tea)).status, 400);
  assert.equal(store.orders.length, 0);
});

test("two overlapping calls with one key make one order", async () => {
  const store = makeStore();
  const both = await Promise.all([
    placeOrder(store, "k-1", tea),
    placeOrder(store, "k-1", tea),
  ]);
  assert.equal(store.orders.length, 1);
  assert.deepEqual(both.map((reply) => reply.status), [201, 200]);
  assert.deepEqual(both[0]?.order, both[1]?.order);
});

test("a retry after the first call finished replays it", async () => {
  const store = makeStore();
  const first = await placeOrder(store, "k-1", tea);
  const again = await placeOrder(store, "k-1", { quantity: 2, sku: "tea-01" });
  assert.deepEqual([again.status, again.replayed], [200, true]);
  assert.deepEqual(again.order, first.order);
  assert.equal(store.orders.length, 1);
});

test("the same key with another body gives 409 and no new order", async () => {
  const store = makeStore();
  await placeOrder(store, "k-1", tea);
  const reply = await placeOrder(store, "k-1", { sku: "tea-01", quantity: 3 });
  assert.equal(reply.status, 409);
  assert.equal(store.orders.length, 1);
});

test("the same key with another body while the first runs gives 409", async () => {
  const store = makeStore();
  const both = await Promise.all([
    placeOrder(store, "k-1", tea),
    placeOrder(store, "k-1", { sku: "tea-01", quantity: 3 }),
  ]);
  assert.deepEqual(both.map((reply) => reply.status), [201, 409]);
  assert.equal(store.orders.length, 1);
});

test("two different keys make two orders", async () => {
  const store = makeStore();
  await Promise.all([placeOrder(store, "k-1", tea), placeOrder(store, "k-2", tea)]);
  assert.equal(store.orders.length, 2);
});

test("a failed attempt releases the key", async () => {
  const store = makeStore();
  await assert.rejects(placeOrder(store, "k-1", { sku: "down-00", quantity: 1 }));
  assert.equal(store.claims.size, 0);
  assert.equal((await placeOrder(store, "k-1", tea)).status, 201);
});
