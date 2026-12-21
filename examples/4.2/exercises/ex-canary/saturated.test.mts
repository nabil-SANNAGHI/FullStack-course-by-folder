// file: examples/4.2/exercises/ex-canary/saturated.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { isSaturated } from "./saturated.mts";

// TODO: write tests with fabricated numbers (no timing) that pin down isSaturated.
test("starter placeholder", () => {
  assert.equal(typeof isSaturated([1], 5), "boolean");
});
