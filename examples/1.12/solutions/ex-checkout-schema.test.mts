// file: examples/1.12/solutions/ex-checkout-schema.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCheckout } from "./ex-checkout-schema.mts";
import type { Checkout } from "./ex-checkout-schema.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("text quantity is converted and an extra key is dropped", () => {
  const result = parseCheckout({
    name: "Ada",
    quantity: "3",
    email: "ada@example.com",
    coupon: "FREE",
  });
  assert.deepEqual(result, {
    ok: true,
    value: { name: "Ada", quantity: 3, email: "ada@example.com" },
  });
});

test("an empty quantity is one error on quantity", () => {
  const result = parseCheckout({ name: "Ada", quantity: "", email: "ada@example.com" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.deepEqual(result.errors, [
      { field: "quantity", message: "Too small: expected number to be >0" },
    ]);
  }
});

test("each bad field is reported, and a non-object is refused", () => {
  const result = parseCheckout({ name: "", quantity: "1.5", email: "nope" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.deepEqual(
      result.errors.map((entry) => entry.field),
      ["name", "quantity", "email"],
    );
  }
  assert.equal(parseCheckout("text").ok, false);
});

test("type tests: the inferred checkout type", () => {
  const same: Equal<
    Checkout,
    { name: string; quantity: number; email: string; note?: string | undefined }
  > = true;
  assert.equal(same, true);
});
