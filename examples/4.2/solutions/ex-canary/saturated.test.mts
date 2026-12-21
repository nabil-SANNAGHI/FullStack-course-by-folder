// file: examples/4.2/solutions/ex-canary/saturated.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { isSaturated } from "./saturated.mts";

test("no samples is not saturated", () => {
  assert.equal(isSaturated([], 5), false);
});

test("all fast is not saturated", () => {
  assert.equal(isSaturated([1, 2, 3], 5), false);
});

test("a sample equal to the limit is not above it", () => {
  assert.equal(isSaturated([5, 5, 5], 5), false);
});

test("more than half above the limit is saturated", () => {
  assert.equal(isSaturated([6, 7, 1], 5), true);
});

test("exactly half above is not saturated", () => {
  assert.equal(isSaturated([6, 7, 1, 2], 5), false);
});

test("one slow sample among fast ones is not saturated", () => {
  assert.equal(isSaturated([900, 1, 1, 1, 1], 5), false);
});

test("a single slow sample is saturated", () => {
  assert.equal(isSaturated([900], 5), true);
});
