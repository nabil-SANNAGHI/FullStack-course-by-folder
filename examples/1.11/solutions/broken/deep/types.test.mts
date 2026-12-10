// file: examples/1.11/solutions/ex-deep-types/types.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ancestors, DeepPartial, Folder, Order } from "./types.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

test("type tests: partial at every depth", () => {
  const whole: Equal<
    DeepPartial<Order>,
    {
      id?: string;
      lines?: { sku?: string; quantity?: number }[];
      shipTo?: { city?: string; zip?: string } | null;
    }
  > = true;
  const noAddress: DeepPartial<Order> = { shipTo: null };
  const oneLine: DeepPartial<Order> = { lines: [{ sku: "MUG" }] };
  assert.equal([whole, noAddress, oneLine].length, 3);
});

test("type tests: the chain stops", () => {
  const chain: Equal<Ancestors<Folder>, [Folder, Folder, Folder]> = true;
  const leaf: Equal<Ancestors<{ name: string; parent: { name: string } }>, [
    { name: string; parent: { name: string } },
  ]> = true;
  assert.equal([chain, leaf].length, 2);
});
