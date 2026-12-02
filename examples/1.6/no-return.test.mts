// file: examples/1.6/no-return.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

function loadCount(): Promise<number> {
  return new Promise<number>((resolve) => setTimeout(() => resolve(2), 20));
}

test("not returned: a wrong expectation passes", () => {
  loadCount().then((count) => assert.equal(count, 1)); // runs after the test ended
});

test("returned: node:test waits for the check", () => {
  return loadCount().then((count) => assert.equal(count, 2));
});
