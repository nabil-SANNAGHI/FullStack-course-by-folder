// file: acme-orders/src/orders/order-number.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { tenantId } from "../domain/ids.mts";
import {
  createOrderNumberSource,
  createTenantOrderNumbers,
} from "./order-number.mts";

const prefixFor = (tenant: string): string => (tenant === "acme-jp" ? "J" : "A");

test("numbers start at 1001 and increase; peek does not advance", () => {
  const source = createOrderNumberSource({ prefix: "A" });
  assert.equal(source.peek(), 1001);
  assert.equal(source.next(), "A-1001");
  assert.equal(source.next(), "A-1002");
  assert.equal(source.peek(), 1003);
  assert.equal(source.peek(), 1003);
});

test("two sources do not share a counter", () => {
  const first = createOrderNumberSource({ prefix: "A" });
  const second = createOrderNumberSource({ prefix: "A" });
  first.next();
  first.next();
  assert.equal(second.next(), "A-1001");
});

test("tenants do not share a counter, even when calls interleave", () => {
  const nextFor = createTenantOrderNumbers(prefixFor);
  const numbers = [
    nextFor(tenantId("acme-demo")),
    nextFor(tenantId("acme-jp")),
    nextFor(tenantId("acme-demo")),
    nextFor(tenantId("acme-jp")),
  ];
  assert.deepEqual(numbers, ["A-1001", "J-1001", "A-1002", "J-1002"]);
});

test("a custom start continues from a saved number", () => {
  const source = createOrderNumberSource({ prefix: "A", start: 2000 });
  assert.equal(source.next(), "A-2000");
});

test("a start that is not a positive integer throws RangeError", () => {
  for (const start of [0, -1, 1.5]) {
    assert.throws(() => createOrderNumberSource({ prefix: "A", start }), RangeError);
  }
});
