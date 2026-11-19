// file: examples/2.3/solutions/ex-order-status.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderReducer } from "./ex-order-status.ts";
import type { OrderState } from "./ex-order-status.ts";

const pending: OrderState = Object.freeze({ id: "o-1", status: "pending" });

test("pending -> paid -> shipped", () => {
  const paid = orderReducer(pending, { type: "paid" });
  const shipped = orderReducer(Object.freeze(paid), { type: "shipped" });
  assert.deepEqual([paid.status, shipped.status], ["paid", "shipped"]);
  assert.equal(pending.status, "pending"); // the input was not changed
});

test("invalid transitions return the same state object", () => {
  const shipped: OrderState = Object.freeze({ id: "o-1", status: "shipped" });
  assert.equal(orderReducer(shipped, { type: "cancelled" }), shipped);
  assert.equal(orderReducer(pending, { type: "shipped" }), pending);
});

test("a paid order can still be cancelled", () => {
  const paid = Object.freeze(orderReducer(pending, { type: "paid" }));
  assert.equal(orderReducer(paid, { type: "cancelled" }).status, "cancelled");
});
