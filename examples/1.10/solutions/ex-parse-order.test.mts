// file: examples/1.10/solutions/ex-parse-order.test.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseOrder } from "./ex-parse-order.mts";

test("a good order gives its total and line count", () => {
  assert.deepEqual(parseOrder('{"total":1250,"lines":[1,2]}'), {
    ok: true,
    total: 12.5,
    lineCount: 2,
  });
});

test("an empty object names the first missing field", () => {
  assert.deepEqual(parseOrder("{}"), { ok: false, message: "total must be a number" });
});

test("wrong shapes and broken text fail without throwing", () => {
  assert.equal(parseOrder('{"total":"12","lines":[]}').ok, false);
  assert.equal(parseOrder("null").ok, false);
  assert.equal(parseOrder("{").ok, false);
});

test("the solution uses neither the any type nor an assertion", () => {
  const source = readFileSync(new URL("./ex-parse-order.mts", import.meta.url), "utf8");
  assert.equal(/\bany\b/.test(source), false);
  assert.equal(/\bas\b/.test(source), false);
});
