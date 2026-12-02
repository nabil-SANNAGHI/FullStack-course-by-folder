// file: examples/1.4/solutions/ex-quantity.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuantity } from "./ex-quantity.mts";

test("whole quantities become numbers", () => {
  assert.equal(parseQuantity("2"), 2);
  assert.equal(parseQuantity(" 3 "), 3);
  assert.equal(parseQuantity("2") + 1, 3); // addition, not "21"
});

test("missing, fractional, zero, negative and junk quantities throw", () => {
  for (const text of ["", "  ", "2.5", "0", "-1", "12px", "1e3x"]) {
    assert.throws(() => parseQuantity(text), RangeError, JSON.stringify(text));
  }
});
