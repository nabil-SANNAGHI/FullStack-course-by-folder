// file: examples/1.11/solutions/ex-order-types.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type {
  OrderDraft,
  OrderLine,
  OrderPatch,
  StatusCount,
} from "./ex-order-types.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: each type has the expected shape", () => {
  const draft: Equal<
    OrderDraft,
    { tenantId: string; note?: string; lines: { sku: string; quantity: number }[] }
  > = true;
  const line: Equal<OrderLine, { sku: string; quantity: number }> = true;
  const counts: Equal<
    StatusCount,
    { draft: number; placed: number; shipped: number }
  > = true;
  const patch: OrderPatch = { status: "placed" };
  // @ts-expect-error a patch may not change the id
  const withId: OrderPatch = { id: "A-2" };
  // @ts-expect-error every status needs a count
  const partial: StatusCount = { draft: 1, placed: 0 };
  assert.equal([draft, line, counts, patch, withId, partial].length, 6);
});
