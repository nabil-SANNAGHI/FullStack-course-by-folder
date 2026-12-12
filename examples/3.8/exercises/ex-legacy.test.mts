// file: examples/3.8/exercises/ex-legacy.test.mts
// T=examples/3.8/exercises
// Your file:  node --import tsx --test $T/ex-legacy.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-legacy.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { rewriteTarget } = (await import(
  `${target}/ex-legacy.mts`
)) as typeof import("./ex-legacy.mts");

test("the first rewrite still works", () => {
  assert.equal(rewriteTarget("/old-products"), "/catalog");
});

test("/legacy/:sku becomes /catalog/:sku", () => {
  assert.equal(rewriteTarget("/legacy/tea-01"), "/catalog/tea-01");
  assert.equal(rewriteTarget("/legacy/mug-7"), "/catalog/mug-7");
});

test("only one segment after /legacy counts", () => {
  assert.equal(rewriteTarget("/legacy"), null);
  assert.equal(rewriteTarget("/legacy/"), null);
  assert.equal(rewriteTarget("/legacy/tea-01/reviews"), null);
});

test("other paths and odd skus are left alone", () => {
  assert.equal(rewriteTarget("/catalog"), null);
  assert.equal(rewriteTarget("/legacyx/tea-01"), null);
  assert.equal(rewriteTarget("/legacy/../backoffice"), null);
  assert.equal(rewriteTarget("/legacy/Tea 01"), null);
});
