// file: examples/1.1/solutions/ex-promo.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Promo } from "./ex-promo.mts";
import { createDiscounter, createStaleDiscounter } from "./ex-promo.mts";

test("the fixed discounter sees a promotion change between calls", () => {
  let promo: Promo = { discountMinor: 500 };
  const discounter = createDiscounter(() => promo);
  assert.equal(discounter(10000), 9500);
  promo = { discountMinor: 1500 }; // the promotion changes
  assert.equal(discounter(10000), 8500);
});

test("the stale discounter keeps the old amount", () => {
  let promo: Promo = { discountMinor: 500 };
  const discounter = createStaleDiscounter(promo);
  promo = { discountMinor: 1500 };
  assert.equal(promo.discountMinor, 1500);
  assert.equal(discounter(10000), 9500); // still 500 off: the bug, pinned by a test
});

test("a discount never makes the total negative", () => {
  const discounter = createDiscounter(() => ({ discountMinor: 1500 }));
  assert.equal(discounter(1000), 0);
});
