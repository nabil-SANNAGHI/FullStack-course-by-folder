// file: examples/1.3/solutions/ex-record-changes.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordChanges } from "./ex-record-changes.mts";

test("each write is recorded and reaches the draft", () => {
  const draft = { sku: "MUG", quantity: 1 };
  const { proxy, changes } = recordChanges(draft);
  proxy.quantity = 3;
  proxy.sku = "CUP";
  assert.deepEqual(changes, ["set quantity = 3", "set sku = CUP"]);
  assert.deepEqual(draft, { sku: "CUP", quantity: 3 });
});

test("a read records nothing", () => {
  const { proxy, changes } = recordChanges({ sku: "MUG", quantity: 1 });
  assert.equal(proxy.quantity, 1);
  assert.deepEqual(changes, []);
});
