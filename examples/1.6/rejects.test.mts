// file: examples/1.6/rejects.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

// async, so a bad argument rejects the returned promise instead of throwing
async function loadPage(size: number): Promise<number> {
  if (size < 1) throw new RangeError(`page size must be at least 1, got ${size}`);
  return size;
}

test("an async test: node:test waits for its promise", async () => {
  assert.equal(await loadPage(2), 2);
});

test("assert.rejects checks the rejection's class", async () => {
  await assert.rejects(loadPage(0), RangeError); // without await, it runs too late
});

test("not awaited: a wrong expectation passes", () => {
  assert.rejects(loadPage(1), RangeError); // no await: loadPage(1) fulfills unseen
});
