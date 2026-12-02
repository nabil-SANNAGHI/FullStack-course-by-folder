// file: examples/1.1/equal-objects.test.mts
// The first test fails on purpose: assert.equal compares identity for objects.
import assert from "node:assert/strict";
import { test } from "node:test";

interface OrderLine {
  readonly sku: string;
  readonly quantity: number;
}

function line(sku: string, quantity: number): OrderLine {
  return { sku, quantity };
}

test("equal: same contents, different objects", () => {
  assert.equal(line("TEA-1", 2), { sku: "TEA-1", quantity: 2 });
});

test("deepEqual: same contents", () => {
  assert.deepEqual(line("TEA-1", 2), { sku: "TEA-1", quantity: 2 });
});
