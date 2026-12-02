// file: examples/1.4/solutions/ex-same-value-zero.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { sameValueZero } from "./ex-same-value-zero.mts";

const order = { id: "A-1" };
// Each row: a, b, and whether SameValueZero calls them equal
const rows: readonly (readonly [unknown, unknown, boolean])[] = [
  [Number.NaN, Number.NaN, true],
  [0, -0, true],
  ["1", 1, false],
  [null, undefined, false],
  [{ id: "A-1" }, { id: "A-1" }, false], // two objects, equal-looking
  [order, order, true], // one object
  [0n, -0n, true],
];

test("agrees with Array.prototype.includes", () => {
  for (const [a, b, expected] of rows) {
    assert.equal(sameValueZero(a, b), expected, `${String(a)} vs ${String(b)}`);
    assert.equal([a].includes(b), expected);
  }
});

test("differs from === on NaN and from Object.is on -0", () => {
  const nan: number = Number.NaN; // a variable: tsc rejects a NaN literal compare
  assert.equal(nan === nan, false);
  assert.equal(sameValueZero(nan, nan), true);
  assert.equal(Object.is(0, -0), false);
  assert.equal(sameValueZero(0, -0), true);
});
