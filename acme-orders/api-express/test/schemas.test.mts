// file: acme-orders/api-express/test/schemas.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeCursor } from "../../server/src/codec/cursor.mts";
import { listQuery, orderBody } from "../src/orders/schemas.mts";
import { formatIssues } from "../src/validation/issues.mts";

const limitOf = (limit: unknown) => {
  const result = listQuery.safeParse(limit === undefined ? {} : { limit });
  return result.success ? result.data.limit : "invalid";
};

test("limit: whole numbers 1 to 100, 20 when absent, nothing else", () => {
  assert.equal(limitOf(undefined), 20);
  assert.equal(limitOf("1"), 1);
  assert.equal(limitOf("100"), 100);
  for (const bad of ["", "abc", "0x10", "1e2", " 7", "0", "101", "1000", ["1", "2"]]) {
    assert.equal(limitOf(bad), "invalid", String(bad));
  }
});

test("a cursor that does not decode is an issue on `cursor`", () => {
  const result = listQuery.safeParse({ cursor: "AAAA" });
  assert.equal(result.success, false);
  const issue = result.error?.issues[0];
  assert.deepEqual(issue?.path, ["cursor"]);
  assert.equal(issue?.message, "cursor has an unknown version or is too short");
});

test("a good cursor decodes, and keys the schema does not know are stripped", () => {
  const cursor = encodeCursor({ createdAtMs: 2, id: "PO-2" });
  const result = listQuery.safeParse({ cursor, limit: "5", extra: "x" });
  assert.deepEqual(result.data, { limit: 5, cursor: { createdAtMs: 2, id: "PO-2" } });
});

test("orderBody returns the parsed order, or the core's own message", () => {
  const order = {
    ref: "PO-1",
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
  assert.deepEqual(orderBody.safeParse(order).data, order);
  const bad = orderBody.safeParse({ ref: "PO-1" });
  assert.equal(bad.success, false);
  const message = formatIssues(bad.error?.issues ?? []);
  assert.ok(message.startsWith("supplier row is invalid: tenantId: "), message);
  assert.equal(formatIssues(orderBody.safeParse(undefined).error?.issues ?? [])
    .startsWith("supplier row is invalid: "), true);
});
