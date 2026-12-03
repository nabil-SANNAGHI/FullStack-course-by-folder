// file: examples/1.8/solutions/ex-units-pkg/units.test.mts
// Solution to "Independent: a units package" (Section 1.8.10). The test lives inside
// the package, so it imports the package by its own name (self-reference).
import assert from "node:assert/strict";
import { test } from "node:test";
import { toGrams } from "units-kit";
import { formatGrams } from "units-kit/format";

test("the main entry point converts to grams", () => {
  assert.equal(toGrams(2.5, "kg"), 2500);
  assert.equal(toGrams(1, "lb"), 454);
  assert.throws(() => toGrams(1, "oz"), RangeError);
});

test("the format subpath formats grams", () => {
  assert.equal(formatGrams(2500), "2.5 kg");
  assert.equal(formatGrams(250), "250 g");
});

test("a deep import past exports is rejected", async () => {
  // A variable: tsc would reject the literal text (Section 1.8.6).
  const deepPath = "units-kit/src/internal/factors.mts";
  await assert.rejects(import(deepPath), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
});
