// file: examples/1.10/solutions/ex-refund-state.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { describeState, transition } from "./ex-refund-state.mts";
import type { Order } from "./ex-refund-state.mts";

const shipped: Order = { status: "shipped", lines: 2, tracking: "T1" };
const refund = { type: "refund", amountMinor: 500 } as const;

test("a shipped order can be refunded", () => {
  assert.deepEqual(transition(shipped, refund), {
    ok: true,
    order: { status: "refunded", amountMinor: 500 },
  });
});

test("no other state accepts a refund", () => {
  const others: Order[] = [
    { status: "draft", lines: 1 },
    { status: "placed", lines: 1 },
    { status: "cancelled", reason: "by customer" },
    { status: "refunded", amountMinor: 500 },
  ];
  for (const order of others) assert.equal(transition(order, refund).ok, false);
});

test("a refunded order is final and describes itself", () => {
  const refunded: Order = { status: "refunded", amountMinor: 500 };
  assert.deepEqual(transition(refunded, { type: "cancel" }), {
    ok: false,
    error: "a refunded order is final",
  });
  assert.equal(describeState(refunded), "refunded 500");
});

test("the earlier transitions still work", () => {
  const placed = transition({ status: "draft", lines: 2 }, { type: "place" });
  assert.equal(placed.ok && describeState(placed.order), "placed with 2 lines");
});
