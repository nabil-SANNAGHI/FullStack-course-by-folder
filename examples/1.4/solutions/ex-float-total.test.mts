// file: examples/1.4/solutions/ex-float-total.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutTotals, parseCents } from "./ex-float-total.mts";

test("parseCents reads digits, never doubles", () => {
  assert.equal(parseCents("24.95"), 2495);
  assert.equal(parseCents("0.1"), 10);
  // Number.parseFloat("19.99") * 100 is 1998.9999999999998
  assert.equal(parseCents("19.99"), 1999);
  for (const text of ["", "1.999", "-1.00", "1,50", "$5"]) {
    assert.throws(() => parseCents(text), RangeError, JSON.stringify(text));
  }
});

test("the tax tie rounds half-even, matching finance", () => {
  assert.deepEqual(checkoutTotals(["24.95", "24.95", "0.10"]), {
    subtotal: 5000,
    tax: 412,
    total: 5412,
  });
});
