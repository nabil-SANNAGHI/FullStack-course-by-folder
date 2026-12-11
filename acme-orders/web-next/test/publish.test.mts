import assert from "node:assert/strict";
import { test } from "node:test";
import { addProduct, listProducts } from "../src/products/listProducts";
import { publishProductSchema, toCents } from "../src/shop/publishSchema";
import { canPublish } from "../src/shop/session";

test("toCents turns a decimal string into integer cents", () => {
  assert.equal(toCents("4.5"), 450);
  assert.equal(toCents("4.50"), 450);
  assert.equal(toCents("12"), 1200);
  assert.equal(toCents("0.07"), 7);
});

test("the schema trims, converts the price and keeps the SKU lowercase", () => {
  const parsed = publishProductSchema.safeParse({
    sku: " mug-03 ",
    name: " Enamel mug ",
    price: "8.90",
  });
  assert.deepEqual(parsed.data, { sku: "mug-03", name: "Enamel mug", price: 890 });
  const upper = publishProductSchema.safeParse({
    sku: "MUG-03",
    name: "Mug",
    price: "1",
  });
  assert.equal(upper.success, false);
});

test("the schema names the field and the rule that failed", () => {
  const free = publishProductSchema.safeParse({ sku: "mug-03", name: "Mug", price: "0" });
  assert.equal(free.error?.issues[0]?.message, "Price must be above 0.");
  const words = publishProductSchema.safeParse({
    sku: "mug-03",
    name: "Mug",
    price: "ten",
  });
  assert.equal(words.error?.issues[0]?.message, "Enter a price like 4.50.");
  const short = publishProductSchema.safeParse({ sku: "mug-03", name: "M", price: "1" });
  assert.equal(short.error?.issues[0]?.message, "Name is too short.");
});

test("addProduct appends once and refuses a repeated SKU", () => {
  const before = listProducts().length;
  assert.equal(addProduct({ sku: "pot-09", name: "Teapot", priceCents: 2400 }), true);
  assert.equal(addProduct({ sku: "pot-09", name: "Other", priceCents: 1 }), false);
  assert.equal(listProducts().length, before + 1);
  assert.equal(listProducts().at(-1)?.name, "Teapot");
});

test("only staff may publish", () => {
  assert.equal(canPublish({ user: "ana", tenant: "acme", role: "staff" }), true);
  assert.equal(canPublish({ user: "bo", tenant: "globex", role: "shopper" }), false);
});
