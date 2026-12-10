// file: examples/1.12/solutions/broken/parse-dont-validate/order.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOrder, ship, shipInput, ValidationError } from "./order.mts";
import type { Order, Result } from "./order.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("a good order parses and ships", () => {
  assert.deepEqual(parseOrder({ id: "A-1", quantity: 2 }), {
    ok: true,
    value: { id: "A-1", quantity: 2 },
  });
  assert.equal(shipInput({ id: "A-1", quantity: 2 }), "shipped A-1 x2");
});

test("a bad order is a Result, not a throw", () => {
  const result = parseOrder({ id: "A-1", quantity: "2" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.error instanceof ValidationError);
    assert.deepEqual(result.error.issues, [
      "quantity: Invalid input: expected number, received string",
    ]);
  }
  assert.match(shipInput(null), /^rejected: /);
});

test("type tests: unchecked input cannot reach ship", () => {
  const raw: unknown = { id: "A-1", quantity: 2 };
  // @ts-expect-error an unknown value is not an Order
  ship(raw);
  const parsed = parseOrder(raw);
  const sameResult: Equal<typeof parsed, Result<Order, ValidationError>> = true;
  // @ts-expect-error the value exists only after the ok check
  const early = parsed.value;
  if (parsed.ok) {
    const isOrder: Equal<typeof parsed.value, Order> = true;
    assert.equal(ship(parsed.value), "shipped A-1 x2");
    assert.equal(isOrder, true);
  }
  assert.equal([sameResult, early].length, 2);
});
