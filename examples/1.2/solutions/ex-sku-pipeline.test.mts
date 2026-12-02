// file: examples/1.2/solutions/ex-sku-pipeline.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSku, pipe, toUpper, withPrefix } from "./ex-sku-pipeline.mts";

test("normalizeSku trims, uppercases and prefixes", () => {
  assert.equal(normalizeSku("  mug-01 "), "ACME-MUG-01");
});

test("steps run left to right, so order changes the result", () => {
  assert.equal(pipe(withPrefix("acme"), toUpper)("mug"), "ACME-MUG");
  assert.equal(pipe(toUpper, withPrefix("acme"))("mug"), "acme-MUG");
});

test("an empty pipe returns its input unchanged", () => {
  assert.equal(pipe()(" mug "), " mug ");
});
