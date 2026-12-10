// file: examples/1.12/solutions/ex-strict-flags/src.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ada, Cart, double, errorText, firstSku, settings } from "./src.mts";

test("the six fixed spots behave", () => {
  assert.equal(firstSku([]), undefined);
  assert.equal(firstSku(["A"]), "A");
  assert.deepEqual(settings, {});
  assert.equal(errorText(() => { throw new Error("boom"); }), "boom");
  assert.equal(errorText(() => { throw "text"; }), "text");
  assert.equal(double(4), 8);
  assert.equal(new Cart("Ada").owner, "Ada");
  assert.equal(ada(), "Dr. Ada");
});
