// file: examples/3.6/exercises/ex-authorise.test.mts
// Your file:  node --test examples/3.6/exercises/ex-authorise.test.mts
// Solution:   SOLUTION=1 node --test examples/3.6/exercises/ex-authorise.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Session, Shop } from "./ex-authorise.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { removeProductAction } = (await import(
  `${target}/ex-authorise.mts`
)) as typeof import("./ex-authorise.mts");

function shopFor(session: Session | null): Shop {
  return { products: ["mug-01", "tea-02"], getSession: async () => session };
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

test("staff can remove a product", async () => {
  const shop = shopFor({ user: "ana", role: "staff" });
  const result = await removeProductAction(shop, form({ sku: "mug-01" }));
  assert.deepEqual(result, { status: "removed", sku: "mug-01" });
  assert.deepEqual(shop.products, ["tea-02"]);
});

test("a shopper is refused even when the form claims role=staff", async () => {
  const shop = shopFor({ user: "bo", role: "shopper" });
  const result = await removeProductAction(shop, form({ sku: "mug-01", role: "staff" }));
  assert.equal(result.status, "refused");
  assert.deepEqual(shop.products, ["mug-01", "tea-02"]);
});

test("nobody signed in is refused and nothing is removed", async () => {
  const shop = shopFor(null);
  const result = await removeProductAction(shop, form({ sku: "mug-01", role: "staff" }));
  assert.deepEqual(result, { status: "refused", reason: "Sign in first." });
  assert.deepEqual(shop.products, ["mug-01", "tea-02"]);
});
