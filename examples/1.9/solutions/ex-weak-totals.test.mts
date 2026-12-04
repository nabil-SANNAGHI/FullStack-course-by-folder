// file: examples/1.9/solutions/ex-weak-totals.test.mts
// Run: node --disable-warning=ExperimentalWarning --test --test-timeout=5000 <file>
import assert from "node:assert/strict";
import { test } from "node:test";
import { queryObjects } from "node:v8";
import { cacheTotals } from "./ex-weak-totals.mts";
import type { OrderRow } from "./ex-weak-totals.mts";

// A class, so queryObjects can count the live test orders (Section 1.9.3). It has
// the fields of OrderRow, so TypeScript accepts it wherever an OrderRow is expected.
class TestOrder {
  readonly id: string;
  readonly lineTotalsMinor: readonly number[];
  constructor(id: string, lineTotalsMinor: readonly number[]) {
    this.id = id;
    this.lineTotalsMinor = lineTotalsMinor;
  }
}

// Wraps a summing compute function and counts how often it runs.
function counted(): { total: (order: OrderRow) => number; calls: () => number } {
  let calls = 0;
  const total = cacheTotals((order) => {
    calls += 1;
    return order.lineTotalsMinor.reduce((sum, line) => sum + line, 0);
  });
  return { total, calls: () => calls };
}

test("computes once per order object", () => {
  const { total, calls } = counted();
  const order = new TestOrder("A-1", [1_000, 750]);
  assert.equal(total(order), 1_750);
  assert.equal(total(order), 1_750);
  assert.equal(calls(), 1);
});

test("an equal but different object is computed again", () => {
  const { total, calls } = counted();
  total(new TestOrder("A-1", [1_000, 750]));
  total(new TestOrder("A-1", [1_000, 750])); // same fields, another object
  assert.equal(calls(), 2);
});

test("the cache keeps no order alive", () => {
  const { total } = counted();
  const live = (): number => queryObjects(TestOrder, { format: "count" });
  const before = live();
  for (let i = 0; i < 1_000; i += 1) total(new TestOrder(`A-${i}`, [100]));
  assert.equal(live() - before, 0); // queryObjects collects first, then counts
});
