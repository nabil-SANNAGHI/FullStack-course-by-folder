// A stand-in for the app's tests (Section 3.11.2): the fixture keeps one so a
// whole-project trace has a test folder to sweep in.
import assert from "node:assert/strict";
import { test } from "node:test";

test("fixture marker", () => {
  assert.equal(1 + 1, 2);
});
