// file: examples/2.10/solutions/ex-variable-range.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { offsets, variableRange } from "./ex-variable-range.ts";

// Row starts: 0, 40, 60, 160, 180, 200, 500; full height 520.
const offs = offsets([40, 20, 100, 20, 20, 300, 20]);
const base = { offs, viewportHeight: 100, overscan: 0 };

test("at the top: rows starting above 100 px", () => {
  assert.deepEqual(variableRange({ ...base, scrollTop: 0 }), { first: 0, last: 3 });
});

test("mid-list: rows 3-5 visible, one row of overscan each side", () => {
  const range = variableRange({ ...base, scrollTop: 170, overscan: 1 });
  assert.deepEqual(range, { first: 2, last: 7 });
});

test("an empty list renders nothing", () => {
  const range = variableRange({ ...base, offs: offsets([]), scrollTop: 0 });
  assert.deepEqual(range, { first: 0, last: 0 });
});

test("a negative scrollTop counts as the top", () => {
  assert.deepEqual(variableRange({ ...base, scrollTop: -50 }), { first: 0, last: 3 });
});

test("an overshooting scrollTop still renders the last row", () => {
  assert.deepEqual(variableRange({ ...base, scrollTop: 9999 }), { first: 6, last: 7 });
});
