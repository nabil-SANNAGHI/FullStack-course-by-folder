// file: examples/1.2/broken/impure-counter.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

let pricedCount = 0; // module-level: shared by every test in this file

function priceOrder(subtotalMinor: number, shippingMinor: number): number {
  pricedCount += 1; // side effect: writes a module-level binding
  console.log(`priced order ${pricedCount}`); // side effect: logging
  return subtotalMinor + shippingMinor;
}

test("prices an order with shipping", () => {
  assert.equal(priceOrder(5000, 499), 5499);
  assert.equal(pricedCount, 1);
});

test("prices a free-shipping order", () => {
  assert.equal(priceOrder(8000, 0), 8000);
  assert.equal(pricedCount, 1);
});
