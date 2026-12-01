// file: examples/1.1/shared-state-fixed.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

type NextNumber = () => string;

function createOrderNumbers(tenantId: string, start: number): NextNumber {
  if (!Number.isInteger(start) || start < 1) { // isInteger: true for whole numbers
    throw new RangeError(`start must be a positive integer, got ${start}`);
  }
  let next = start; // one binding per call: each test gets its own
  return () => {
    const number = `${tenantId}-${next}`;
    next += 1;
    return number;
  };
}

test("tenant A gets its first number", () => {
  const nextNumber = createOrderNumbers("A", 1001); // fresh state for this test
  assert.equal(nextNumber(), "A-1001");
});

test("tenant A starts at 1001 after a restart", () => {
  const nextNumber = createOrderNumbers("A", 1001);
  assert.equal(nextNumber(), "A-1001");
  assert.equal(nextNumber(), "A-1002");
});

test("a start below 1 is rejected", () => {
  assert.throws(() => createOrderNumbers("A", 0), RangeError);
});
