// file: examples/1.7/solutions/ex-order-lines.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOrderLines, requireAll } from "./ex-order-lines.mts";

test("an all-good file gives every line", () => {
  const lines = requireAll(parseOrderLines("MUG-1,3\nTEE-2,1\n"));
  assert.deepEqual(lines, [
    { sku: "MUG-1", quantity: 3 },
    { sku: "TEE-2", quantity: 1 },
  ]);
});

test("two bad lines: one AggregateError naming both", () => {
  const results = parseOrderLines("MUG-1,3\nTEE-2,-1\n,2\nCAP-4,1");
  assert.throws(
    () => requireAll(results),
    (error: unknown) => {
      if (!(error instanceof AggregateError)) return false;
      assert.equal(error.message, "2 of 4 lines invalid");
      assert.deepEqual(error.errors.map(String), [
        'ValidationError: line 2: bad quantity "-1"',
        "ValidationError: line 3: no SKU",
      ]);
      return true;
    },
  );
});

test("an empty file gives no lines and no error", () => {
  const results = parseOrderLines("");
  assert.deepEqual(results, []);
  assert.deepEqual(requireAll(results), []);
});
