// file: examples/2.9/solutions/ex-cart-migration.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCartStore, v1Key, v2Key, type CartLine } from "./ex-cart-migration.ts";

// An in-memory Storage subset: every test starts from its own seed.
function memoryStorage(seed: Record<string, string>) {
  const items = new Map(Object.entries(seed));
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
  return { items, storage };
}

const line = (productId: string): CartLine => ({
  productId,
  name: productId,
  unitPrice: { amountMinor: 900, currency: "USD" },
  quantity: 1,
});
const ids = (lines: CartLine[]) => lines.map((l) => l.productId);

test("v1 present: lines load and only the v2 key remains", () => {
  const { items, storage } = memoryStorage({
    [v1Key("t-1")]: JSON.stringify({ lines: [line("lamp")] }), // raw CartState
  });
  const store = createCartStore("t-1", () => storage);
  assert.deepEqual(ids(store.getState().lines), ["lamp"]);
  assert.deepEqual([...items.keys()], [v2Key("t-1")]);
});

test("v1 corrupt: an empty cart and no keys left", () => {
  const { items, storage } = memoryStorage({ [v1Key("t-1")]: '{"lines":[' });
  const store = createCartStore("t-1", () => storage);
  assert.deepEqual(store.getState().lines, []);
  assert.deepEqual([...items.keys()], []);
});

test("v2 present: v2 wins and v1 is not touched", () => {
  const { items, storage } = memoryStorage({
    [v1Key("t-1")]: JSON.stringify({ lines: [line("lamp")] }),
    [v2Key("t-1")]: JSON.stringify({ state: { lines: [line("mug")] }, version: 0 }),
  });
  const store = createCartStore("t-1", () => storage);
  assert.deepEqual(ids(store.getState().lines), ["mug"]);
  assert.deepEqual([...items.keys()], [v1Key("t-1"), v2Key("t-1")]);
});
