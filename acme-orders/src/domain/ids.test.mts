// file: acme-orders/src/domain/ids.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, sku, tenantId } from "./ids.mts";
import type { OrderId, Sku, TenantId } from "./ids.mts";

test("a valid id is the same text, and the brand leaves no trace at run time", () => {
  const id = orderId("A-1001");
  assert.equal(id, "A-1001");
  assert.equal(typeof id, "string");
  assert.equal(JSON.stringify({ id }), '{"id":"A-1001"}');
  assert.equal(Object.keys(Object(id)).includes("__brand"), false);
});

test("blank, padded and over-long text is refused with INVALID_INPUT", () => {
  for (const make of [tenantId, orderId, sku]) {
    for (const raw of ["", " ", " A-1", "A-1 ", "x".repeat(65)]) {
      assert.throws(() => make(raw), { name: "ValidationError", code: "INVALID_INPUT" });
    }
  }
  assert.doesNotThrow(() => sku("x".repeat(64)));
});

test("the message names the kind of id and quotes the text", () => {
  assert.throws(() => tenantId(" acme"), {
    message: 'tenant id must be 1-64 characters without leading or trailing spaces, ' +
      'got " acme"',
  });
});

test("ids that other tests use are valid, spaces and newlines inside included", () => {
  assert.equal(sku("A-1 \"rush\""), 'A-1 "rush"');
  assert.equal(tenantId("line\nbreak"), "line\nbreak");
});

// Type tests: `npm run typecheck` checks them (a @ts-expect-error that hides no error
// fails to compile); `npm test` only runs them, which is harmless: each call returns.
test("type tests: brands refuse each other and plain text", () => {
  const tenant: TenantId = tenantId("acme");
  const order: OrderId = orderId("A-1001");
  const item: Sku = sku("MUG");
  const wantsTenant = (value: TenantId): string => value;
  assert.equal(wantsTenant(tenant), "acme");
  // @ts-expect-error an OrderId is not a TenantId
  assert.equal(wantsTenant(order), "A-1001");
  // @ts-expect-error plain text is not a TenantId
  assert.equal(wantsTenant("acme"), "acme");
  // @ts-expect-error a Sku is not an OrderId
  const wrong: OrderId = sku("MUG");
  assert.equal(wrong, item);
  const text: string = order; // a brand is still a string: this compiles
  assert.equal(text, "A-1001");
});
