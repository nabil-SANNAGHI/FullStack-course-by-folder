// file: examples/3.9/exercises/ex-twitter.test.mts
// T=examples/3.9/exercises
// Your file:  node --import tsx --test $T/ex-twitter.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-twitter.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { productMetadata } = (await import(
  `${target}/ex-twitter.mts`
)) as typeof import("./ex-twitter.mts");

const tea = { sku: "tea-01", name: "Green tea", priceCents: 450 };

test("the title and description are still there", () => {
  assert.equal(productMetadata(tea).title, "Green tea");
  assert.equal(productMetadata(tea).description, "Buy Green tea for 450 cents.");
});

test("a known product gets a large summary card", () => {
  assert.equal(productMetadata(tea).twitter?.card, "summary_large_image");
});

test("the card repeats the title and the description", () => {
  const meta = productMetadata(tea);
  assert.equal(meta.twitter?.title, meta.title);
  assert.equal(meta.twitter?.description, meta.description);
});

test("an unknown product gets no card at all", () => {
  assert.deepEqual(productMetadata(undefined), { title: "Not found" });
});
