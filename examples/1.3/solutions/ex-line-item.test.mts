// file: examples/1.3/solutions/ex-line-item.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { LineItem } from "./ex-line-item.mts";

test("totalMinor follows the quantity", () => {
  const line = LineItem.of("MUG", 2, 1500);
  assert.equal(line.totalMinor, 3000);
  line.quantity = 3;
  assert.equal(line.totalMinor, 4500);
});

test("the setter rejects zero, negative and fractional quantities", () => {
  const line = LineItem.of("MUG", 2, 1500);
  for (const bad of [0, -1, 1.5]) {
    assert.throws(() => {
      line.quantity = bad;
    }, RangeError);
  }
  assert.equal(line.quantity, 2); // unchanged after every failed write
});

test("the factory validates through the setter", () => {
  assert.throws(() => LineItem.of("MUG", 0, 1500), {
    name: "RangeError",
    message: "quantity must be a positive integer, got 0",
  });
});
