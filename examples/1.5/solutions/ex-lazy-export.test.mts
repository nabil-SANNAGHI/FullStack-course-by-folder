// file: examples/1.5/solutions/ex-lazy-export.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderRow } from "./ex-lazy-export.mts";
import { exportFirst, readOrders } from "./ex-lazy-export.mts";

interface Counted {
  readonly rows: Iterable<OrderRow>;
  readonly pulls: () => number;
}

// Wraps a source and counts how many rows a consumer pulls from it
function counting(source: Iterable<OrderRow>): Counted {
  let pulled = 0;
  function* rows(): Generator<OrderRow, void, undefined> {
    for (const row of source) {
      pulled += 1;
      yield row;
    }
  }
  return { rows: rows(), pulls: () => pulled };
}

test("pulls only the orders that 20 lines need", () => {
  const source = counting(readOrders(100000));
  const lines = exportFirst(source.rows, 20);
  assert.equal(lines.length, 20);
  assert.equal(lines[0], "A-0,1000");
  assert.equal(source.pulls(), 58); // placed orders are A-0, A-3, ..., A-57
});

test("gives the same lines as the eager array version", () => {
  const eager = [...readOrders(300)]
    .filter((order) => order.status === "placed")
    .map((order) => `${order.id},${order.totalMinor}`)
    .slice(0, 20);
  assert.deepEqual(exportFirst(readOrders(300), 20), eager);
});

test("a short source gives fewer lines", () => {
  assert.deepEqual(exportFirst(readOrders(4), 20), ["A-0,1000", "A-3,1003"]);
});
