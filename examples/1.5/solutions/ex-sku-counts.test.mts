// file: examples/1.5/solutions/ex-sku-counts.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { countSkus, skusByCount } from "./ex-sku-counts.mts";

test("constructor and __proto__ are counted like any other SKU", () => {
  const counts = countSkus(["constructor", "__proto__", "constructor", "MUG"]);
  assert.equal(counts.get("constructor"), 2);
  assert.equal(counts.get("__proto__"), 1);
  assert.equal(counts.size, 3);
});

test("entries come highest count first, ties by SKU", () => {
  assert.deepEqual(skusByCount(["TEE", "MUG", "constructor", "MUG", "CAP"]), [
    ["MUG", 2],
    ["CAP", 1],
    ["constructor", 1],
    ["TEE", 1],
  ]);
  assert.deepEqual(skusByCount([]), []);
});
