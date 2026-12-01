// file: examples/1.1/solutions/ex-tenant-numbers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createTenantNumbers } from "./ex-tenant-numbers.mts";

const prefixFor = (tenantId: string): string => tenantId.charAt(0).toUpperCase();

test("restore continues one tenant after its last issued number", () => {
  const numbers = createTenantNumbers(prefixFor);
  numbers.restore("acme-demo", 2000);
  assert.equal(numbers.next("acme-demo"), "A-2001");
  assert.equal(numbers.next("beta"), "B-1001");
});

test("reset starts one tenant again and leaves the others alone", () => {
  const numbers = createTenantNumbers(prefixFor);
  numbers.next("acme-demo");
  numbers.next("beta");
  numbers.reset("acme-demo");
  assert.equal(numbers.next("acme-demo"), "A-1001");
  assert.equal(numbers.next("beta"), "B-1002");
});

test("restore rejects a number that is not a positive integer", () => {
  const numbers = createTenantNumbers(prefixFor);
  assert.throws(() => numbers.restore("acme-demo", 0), RangeError);
  assert.throws(() => numbers.restore("acme-demo", 1.5), RangeError);
});

test("the map is not exposed", () => {
  const numbers = createTenantNumbers(prefixFor);
  assert.deepEqual(Object.keys(numbers), ["next", "restore", "reset"]);
});
