// file: examples/1.3/solutions/ex-clone-cart.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Cart } from "./ex-clone-cart.mts";

test("the clone is a Cart with equal lines", () => {
  const cart = Cart.fromLines([{ sku: "MUG", quantity: 2 }]);
  const copy = cart.clone();
  assert.ok(copy instanceof Cart);
  assert.notEqual(copy, cart);
  assert.deepEqual(copy.lines, cart.lines);
});

test("changing the clone leaves the original alone", () => {
  const cart = Cart.fromLines([{ sku: "MUG", quantity: 2 }]);
  const copy = cart.clone();
  copy.add("CUP", 1);
  assert.equal(cart.lines.length, 1);
  assert.equal(copy.lines.length, 2);
});
