// file: examples/3.9/exercises/ex-locale.test.mts
// T=examples/3.9/exercises
// Your file:  node --import tsx --test $T/ex-locale.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-locale.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { pickLocale } = (await import(
  `${target}/ex-locale.mts`
)) as typeof import("./ex-locale.mts");

test("the cookie still wins", () => {
  assert.equal(pickLocale("en", "ja"), "en");
  assert.equal(pickLocale("fr", "ja"), "ja");
});

test("a language-only match: ja-JP is ja", () => {
  assert.equal(pickLocale(undefined, "ja-JP"), "ja");
  assert.equal(pickLocale(undefined, "JA-jp"), "ja");
});

test("the best known language wins, not the first one written", () => {
  assert.equal(pickLocale(undefined, "fr,ja;q=0.5"), "ja");
  assert.equal(pickLocale(undefined, "en;q=0.1,ja;q=0.9"), "ja");
});

test("a quality tie goes to the language written first", () => {
  assert.equal(pickLocale(undefined, "ja;q=0.8,en;q=0.8"), "ja");
  assert.equal(pickLocale(undefined, "en;q=0.8,ja;q=0.8"), "en");
});

test("q=0 means not acceptable", () => {
  assert.equal(pickLocale(undefined, "ja;q=0,en"), "en");
});

test("nothing known, or no header, gives English", () => {
  assert.equal(pickLocale(undefined, "fr,de;q=0.5"), "en");
  assert.equal(pickLocale(undefined, null), "en");
});
