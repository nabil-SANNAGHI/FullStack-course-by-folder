// file: examples/1.4/solutions/ex-allocate-discount.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { allocate, lineDiscounts } from "./ex-allocate-discount.mts";

const sum = (values: readonly number[]): number => values.reduce((a, v) => a + v, 0);

test("line discounts add up to the order's discount", () => {
  const shares = lineDiscounts([1995, 1995, 1250], 1000);
  assert.deepEqual(shares, [200, 199, 125]);
  assert.equal(sum(shares), 524);
});

test("shares always sum to the total, refunds included", () => {
  for (let total = -1000; total <= 1000; total += 7) {
    assert.equal(sum(allocate(total, [3, 1, 1])), total, `total ${total}`);
  }
  assert.deepEqual(allocate(-524, [1995, 1995, 1250]), [-200, -199, -125]);
});

test("weights that sum to zero throw", () => {
  assert.throws(() => allocate(100, [0, 0]), RangeError);
});
