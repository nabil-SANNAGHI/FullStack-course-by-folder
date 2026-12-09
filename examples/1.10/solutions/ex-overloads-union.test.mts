// file: examples/1.10/solutions/ex-overloads-union.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { lookup } from "./ex-overloads-union.mts";

function lookupAny(query: string | readonly string[]) {
  return lookup(query);
}

test("the third overload accepts a union argument", () => {
  assert.deepEqual(lookupAny(["a", "zzz"]), [{ id: "a", name: "Mug" }]);
  assert.equal(lookupAny("zzz"), undefined);
});
