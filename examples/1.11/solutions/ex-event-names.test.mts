// file: examples/1.11/solutions/ex-event-names.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { EventName, Handlers, Namespace } from "./ex-event-names.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: names, handlers and namespaces", () => {
  const names: Equal<
    EventName<"order", "placed" | "shipped">,
    "order.placed" | "order.shipped"
  > = true;
  const handlers: Equal<
    Handlers<"placed" | "shipped">,
    { onPlaced: () => void; onShipped: () => void }
  > = true;
  const one: Equal<Namespace<"order.placed">, "order"> = true;
  const many: Equal<
    Namespace<"order.placed" | "invoice.paid">,
    "order" | "invoice"
  > = true;
  const plain: Equal<Namespace<"plain">, "plain"> = true;
  // @ts-expect-error "shiped" is a typo
  const typo: EventName<"order", "placed" | "shipped"> = "order.shiped";
  assert.equal([names, handlers, one, many, plain, typo].length, 6);
});
