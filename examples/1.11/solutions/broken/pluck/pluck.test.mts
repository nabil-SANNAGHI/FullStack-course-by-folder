// file: examples/1.11/solutions/ex-pluck/pluck.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { pluck } from "./pluck.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const orders = [
  { id: "A-1", total: 1250 },
  { id: "A-2", total: 400 },
];

test("pluck returns one property of every row", () => {
  assert.deepEqual(pluck(orders, "id"), ["A-1", "A-2"]);
  assert.deepEqual(pluck(orders, "total"), [1250, 400]);
});

test("type tests: the result type follows the key", () => {
  const ids = pluck(orders, "id");
  const totals = pluck(orders, "total");
  const idsAreStrings: Equal<typeof ids, string[]> = true;
  const totalsAreNumbers: Equal<typeof totals, number[]> = true;
  // @ts-expect-error "totl" is not a key of the rows
  const typo = pluck(orders, "totl");
  assert.equal([idsAreStrings, totalsAreNumbers, typo].length, 3);
});
