// file: examples/1.12/solutions/ex-guards.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { assertOrderRow, isOrderRow } from "./ex-guards.mts";
import type { OrderRow } from "./ex-guards.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const good = { id: "A-1", lines: [{ sku: "MUG", quantity: 2 }] };
const line = { sku: "MUG", quantity: 2 };

test("good rows pass", () => {
  assert.equal(isOrderRow(good), true);
  assert.equal(isOrderRow({ id: "A-1", lines: [] }), true);
});

test("every missing field and wrong type is refused", () => {
  const bad: unknown[] = [
    null,
    "text",
    [],
    {},
    { lines: [] },
    { id: "A-1" },
    { id: 7, lines: [] },
    { id: "A-1", lines: "none" },
    { id: "A-1", lines: [null] },
    { id: "A-1", lines: [{ quantity: 2 }] },
    { id: "A-1", lines: [{ sku: "MUG" }] },
    { id: "A-1", lines: [{ ...line, sku: 5 }] },
    { id: "A-1", lines: [{ ...line, quantity: "2" }] },
    { id: "A-1", lines: [{ ...line, quantity: NaN }] },
    { id: "A-1", lines: [{ ...line, quantity: 1.5 }] },
  ];
  for (const value of bad) {
    assert.equal(isOrderRow(value), false, JSON.stringify(value));
    assert.throws(() => assertOrderRow(value), TypeError, JSON.stringify(value));
  }
});

test("type tests: the assertion narrows unknown to OrderRow", () => {
  function useRow(input: unknown): true {
    assertOrderRow(input);
    const narrowed: Equal<typeof input, OrderRow> = true;
    return narrowed;
  }
  assert.equal(useRow(good), true);
});
