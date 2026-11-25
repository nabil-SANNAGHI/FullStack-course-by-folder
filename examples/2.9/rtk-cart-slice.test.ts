// file: examples/2.9/rtk-cart-slice.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { added, cartSlice, quantityChanged } from "./rtk-cart-slice.ts";

// The reducer is a pure function: no store, no React, no DOM.
const reducer = cartSlice.reducer;
const lamp = added({ sku: "LAMP-01", priceCents: 900 });

test("adding the same sku twice gives one line with quantity 2", () => {
  const state = reducer(reducer(undefined, lamp), lamp);
  assert.deepEqual(state.lines, [{ sku: "LAMP-01", priceCents: 900, quantity: 2 }]);
});

test("a rejected quantity returns the same state object", () => {
  const state = reducer(undefined, lamp);
  const next = reducer(state, quantityChanged({ sku: "LAMP-01", quantity: 0 }));
  assert.equal(next, state);
});
