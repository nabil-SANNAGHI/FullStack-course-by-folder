// file: examples/2.3/solutions/ex-split-bill.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { splitBill } from "./ex-split-bill.ts";

const sum = (parts: readonly number[]) => parts.reduce((a, b) => a + b, 0);

test("equal weights: the extra cent goes to the earliest payer", () => {
  assert.deepEqual(splitBill(1000, [1, 1, 1]), [334, 333, 333]);
});

test("weighted split: the largest remainder gets the leftover cent", () => {
  const parts = splitBill(1001, [1, 2, 3]);
  assert.deepEqual(parts, [167, 334, 500]);
  assert.equal(sum(parts), 1001);
});

test("parts always sum to the total", () => {
  for (const total of [0, 1, 99, 12345, Number.MAX_SAFE_INTEGER]) {
    assert.equal(sum(splitBill(total, [3, 7, 11, 0])), total);
  }
});

test("invalid input throws RangeError", () => {
  assert.throws(() => splitBill(-1, [1]), RangeError);
  assert.throws(() => splitBill(10.5, [1]), RangeError);
  assert.throws(() => splitBill(10, [1, -1]), RangeError);
  assert.throws(() => splitBill(10, [0, 0]), RangeError);
});
