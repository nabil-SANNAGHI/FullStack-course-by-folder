// The given test file for Challenge 1 (Section 1.10.11). Run it with
// `node --test bugs.test.mts` after copying this folder into solutions/.
import assert from "node:assert/strict";
import { test } from "node:test";
import { describePayment, describeStock, isPlainObject, totalOf } from "./bugs.mts";

test("describeStock tells zero from missing", () => {
  assert.equal(describeStock(0), "out of stock");
  assert.equal(describeStock(5), "in stock");
  assert.equal(describeStock(undefined), "unknown");
});

test("isPlainObject rejects null and arrays", () => {
  assert.equal(isPlainObject({ a: 1 }), true);
  assert.equal(isPlainObject(null), false);
  assert.equal(isPlainObject([]), false);
  assert.equal(isPlainObject("text"), false);
});

test("describePayment uses a key that tells the members apart", () => {
  assert.equal(describePayment({ last4: "4242", reference: "R-7" }), "card ending 4242");
  assert.equal(describePayment({ last4: "4242" }), "card ending 4242");
  assert.equal(describePayment({ iban: "DE00", reference: "R-8" }), "bank transfer R-8");
});

test("totalOf adds numbers and refuses anything else", () => {
  assert.equal(totalOf([1, 2, 3]), 6);
  assert.equal(totalOf(["1", "2"]), 0);
  assert.equal(totalOf([1, "2"]), 0);
  assert.equal(totalOf("12"), 0);
});
