// file: examples/1.10/solutions/ex-overloads.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { lookup } from "./ex-overloads.mts";
import type { Row } from "./ex-overloads.mts";

test("one id gives one row or undefined", () => {
  assert.equal(lookup("a")?.name, "Mug");
  assert.equal(lookup("zzz"), undefined);
});

test("an array gives the rows that exist", () => {
  assert.deepEqual(lookup(["a", "zzz", "b"]).map((row) => row.name), ["Mug", "Pen"]);
});

test("type tests: each call fits only its own result type", () => {
  const one: Row | undefined = lookup("a");
  const many: Row[] = lookup(["a"]);
  // @ts-expect-error a single lookup may be undefined, so it is not a Row
  const notRow: Row = lookup("a");
  // @ts-expect-error an array lookup is an array, not one Row or undefined
  const notArray: Row | undefined = lookup(["a"]);
  assert.equal([one, many, notRow, notArray].length, 4);
});
