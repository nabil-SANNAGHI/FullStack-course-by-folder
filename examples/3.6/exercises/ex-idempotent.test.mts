// file: examples/3.6/exercises/ex-idempotent.test.mts
// Your file:  node --test examples/3.6/exercises/ex-idempotent.test.mts
// Solution:   SOLUTION=1 node --test examples/3.6/exercises/ex-idempotent.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderStore } from "./ex-idempotent.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { createOrderAction } = (await import(
  `${target}/ex-idempotent.mts`
)) as typeof import("./ex-idempotent.mts");

function form(requestId: string): FormData {
  const data = new FormData();
  data.set("requestId", requestId);
  return data;
}

function freshStore(): OrderStore {
  return { orders: [], seen: new Set() };
}

test("two overlapping calls with one request id make one order", async () => {
  const store = freshStore();
  const action = createOrderAction(store);
  await Promise.all([action(form("req-1")), action(form("req-1"))]);
  assert.equal(store.orders.length, 1);
});

test("a retry after the first call finished makes no second order", async () => {
  const store = freshStore();
  const action = createOrderAction(store);
  await action(form("req-1"));
  await action(form("req-1"));
  assert.equal(store.orders.length, 1);
});

test("two different request ids make two orders", async () => {
  const store = freshStore();
  const action = createOrderAction(store);
  await Promise.all([action(form("req-1")), action(form("req-2"))]);
  assert.equal(store.orders.length, 2);
});

test("a call without a request id is rejected", async () => {
  const action = createOrderAction(freshStore());
  await assert.rejects(action(new FormData()), /request id/i);
});
