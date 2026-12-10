// file: examples/1.12/solutions/ex-legacy-types/inventory.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSku, isSku, reserve, stockOf } from "./inventory.mjs";

test("the real module does what the declaration claims", () => {
  assert.equal(stockOf("MUG-1"), 5);
  assert.equal(stockOf("NOPE-0"), undefined);
  assert.deepEqual([isSku("MUG-1"), isSku("mug"), isSku(7)], [true, false, false]);
  assert.throws(() => assertSku("mug"), TypeError);
  assert.equal(assertSku("MUG-1"), undefined);
  assert.equal(reserve("PEN-2", 0), undefined);
  assert.throws(() => reserve("PEN-2", 1), RangeError);
  assert.throws(() => reserve("NOPE-0", 1), RangeError);
  // Last: it changes the module's stock.
  reserve("MUG-1", 2);
  assert.equal(stockOf("MUG-1"), 3);
});
