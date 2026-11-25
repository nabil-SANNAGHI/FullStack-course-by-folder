// file: examples/2.10/window-range.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { windowRange } from "./window-range.ts";

const base = { rowHeight: 32, viewportHeight: 320, count: 5000, overscan: 3 };

test("at the top: 10 visible rows plus 3 below", () => {
  assert.deepEqual(windowRange({ ...base, scrollTop: 0 }), { first: 0, last: 13 });
});

test("mid-list: 3 rows of overscan on each side", () => {
  // 4000 / 32 = 125 is the first visible row; (4000 + 320) / 32 = 135 is past the last.
  assert.deepEqual(windowRange({ ...base, scrollTop: 4000 }), { first: 122, last: 138 });
});

test("at the bottom: never past the end of the list", () => {
  const scrollTop = 5000 * 32 - 320; // the largest scrollTop a browser allows here
  assert.deepEqual(windowRange({ ...base, scrollTop }), { first: 4987, last: 5000 });
});

test("a list shorter than the viewport renders every item", () => {
  const range = windowRange({ ...base, count: 4, scrollTop: 0 });
  assert.deepEqual(range, { first: 0, last: 4 });
});

test("a negative scrollTop counts as the top", () => {
  assert.deepEqual(windowRange({ ...base, scrollTop: -40 }), { first: 0, last: 13 });
});
