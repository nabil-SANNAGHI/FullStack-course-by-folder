// file: examples/1.5/solutions/ex-largest-orders.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Order } from "./ex-largest-orders.mts";
import { largestOrders } from "./ex-largest-orders.mts";

const orders: readonly Order[] = [
  { id: "A-4", totalMinor: 25000 },
  { id: "A-2", totalMinor: 4999 },
  { id: "A-3", totalMinor: 100000 },
  { id: "A-1", totalMinor: 25000 },
];
const ids = (list: readonly Order[]): string[] => list.map((order) => order.id);

test("largest totals first, compared as numbers; the input is unchanged", () => {
  assert.deepEqual(ids(largestOrders(orders, 3)), ["A-3", "A-1", "A-4"]);
  assert.deepEqual(ids(orders), ["A-4", "A-2", "A-3", "A-1"]);
});

test("equal totals sort by id, whatever the input order", () => {
  assert.deepEqual(largestOrders(orders.toReversed(), 4), largestOrders(orders, 4));
});
