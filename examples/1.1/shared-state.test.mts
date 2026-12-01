// file: examples/1.1/shared-state.test.mts
// Fails on purpose: both tests use one module-level counter.
import assert from "node:assert/strict";
import { test } from "node:test";

let next = 1001; // module scope: shared by every test in this file

function nextOrderNumber(tenantId: string): string {
  const number = `${tenantId}-${next}`;
  next += 1;
  return number;
}

test("tenant A gets its first number", () => {
  assert.equal(nextOrderNumber("A"), "A-1001");
});

test("tenant A starts at 1001 after a restart", () => {
  assert.equal(nextOrderNumber("A"), "A-1001");
});
