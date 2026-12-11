import assert from "node:assert/strict";
import { test } from "node:test";
import { addLine, countItems } from "../src/shop/cartStore";
import { addToCartSchema } from "../src/shop/schema";

test("the schema coerces the quantity string and trims the SKU", () => {
  const parsed = addToCartSchema.safeParse({ sku: " tea-01 ", quantity: "2" });
  assert.deepEqual(parsed.data, { sku: "tea-01", quantity: 2 });
});

test("the schema names the field and the rule that failed", () => {
  const zero = addToCartSchema.safeParse({ sku: "tea-01", quantity: "0" });
  assert.equal(zero.error?.issues[0]?.message, "Order at least 1.");
  const empty = addToCartSchema.safeParse({ sku: "", quantity: "1" });
  assert.equal(empty.error?.issues[0]?.message, "Choose a product.");
  const text = addToCartSchema.safeParse({ sku: "tea-01", quantity: "two" });
  assert.equal(text.error?.issues[0]?.message, "Enter a number.");
});

test("carts are separate per tenant and per user", () => {
  addLine("acme", "ana", "tea-01", 2);
  addLine("acme", "ana", "tea-01", 1);
  addLine("globex", "ana", "cup-02", 4);
  assert.equal(countItems("acme", "ana"), 3);
  assert.equal(countItems("globex", "ana"), 4);
  assert.equal(countItems("acme", "bo"), 0);
});
