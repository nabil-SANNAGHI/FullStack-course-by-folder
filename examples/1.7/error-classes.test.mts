// file: examples/1.7/error-classes.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSupplierLine } from "./supplier-line.mts";

test("a bad price is an INVALID_INPUT ValidationError caused by a RangeError", () => {
  // an object matcher: each listed property must be deep-equal; the text is not checked
  assert.throws(() => parseSupplierLine("HAT-2;1;12,50", 3, "S-1002"), {
    name: "ValidationError",
    code: "INVALID_INPUT",
    cause: new RangeError('not a decimal amount: "12,50"'),
  });
});
