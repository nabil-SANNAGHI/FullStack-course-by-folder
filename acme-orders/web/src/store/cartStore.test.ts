// file: acme-orders/web/src/store/cartStore.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { StateStorage } from "zustand/middleware";
import type { Product } from "../catalog/ProductCard.tsx";
import { cartKey, createCartStore, selectItemCount, selectLines } from "./cartStore.ts";
import { safeStorage } from "./storage.ts";

const mug: Product = {
  id: "p-100",
  name: "Mug",
  description: "Blue",
  price: { amountMinor: 1499, currency: "USD" },
};

// An in-memory storage per test: no DOM, nothing shared between tests.
function memoryStorage(seed: Record<string, string> = {}) {
  const items = new Map(Object.entries(seed));
  const storage: StateStorage<void> = {
    getItem: (name) => items.get(name) ?? null,
    setItem: (name, value) => void items.set(name, value),
    removeItem: (name) => void items.delete(name),
  };
  return { storage, items };
}

test("every change goes through the reducer", () => {
  const store = createCartStore("t-1", memoryStorage().storage);
  store.getState().dispatch({ type: "added", product: mug });
  store.getState().dispatch({ type: "added", product: mug });
  assert.deepEqual(
    selectLines(store.getState()).map(({ productId, quantity }) => [productId, quantity]),
    [["p-100", 2]],
  );
  assert.equal(selectItemCount(store.getState()), 2);
});

test("a rejected action keeps the same state object and notifies no one", () => {
  const store = createCartStore("t-1", memoryStorage().storage);
  store.getState().dispatch({ type: "added", product: mug });
  const before = store.getState();
  let calls = 0;
  store.subscribe(() => (calls += 1));
  store.getState().dispatch({ type: "quantityChanged", productId: "p-100", quantity: 0 });
  assert.equal(store.getState(), before);
  assert.equal(calls, 0);
});

test("each tenant saves under its own key and never sees another's lines", () => {
  const { storage, items } = memoryStorage();
  createCartStore("t-1", storage).getState().dispatch({ type: "added", product: mug });
  const other = createCartStore("t-2", storage); // same storage, another tenant
  assert.deepEqual(other.getState().lines, []);
  assert.deepEqual([...items.keys()], ["acme-orders:cart:t-1:v2"]);
  const line = { productId: "p-100", name: "Mug", quantity: 1, unitPrice: mug.price };
  assert.deepEqual(JSON.parse(items.get(cartKey("t-1")) ?? "null"), {
    state: { lines: [line] },
    version: 0, // persist's envelope; partialize kept the lines, not dispatch
  });
});

test("a saved cart is back before the first read (synchronous storage)", () => {
  const { storage } = memoryStorage();
  createCartStore("t-1", storage).getState().dispatch({ type: "added", product: mug });
  const again = createCartStore("t-1", storage); // a reload
  assert.equal(again.persist.hasHydrated(), true);
  assert.equal(selectItemCount(again.getState()), 1);
});

test("corrupt JSON or a cart the guard rejects gives an empty cart", () => {
  const badLine = { productId: "p-1", name: "Mug", quantity: 500, unitPrice: mug.price };
  const saved = [
    '{"state":{"lines":[{"productId":', // cut short
    JSON.stringify({ state: { lines: [badLine] }, version: 0 }), // quantity over 99
  ];
  for (const raw of saved) {
    const { storage } = memoryStorage({ [cartKey("t-1")]: raw });
    assert.deepEqual(createCartStore("t-1", storage).getState().lines, []);
  }
});

test("a storage that throws never breaks dispatch", () => {
  const full: StateStorage<void> = {
    getItem: () => null,
    setItem: () => {
      throw new DOMException("quota exceeded", "QuotaExceededError");
    },
    removeItem: () => {},
  };
  const store = createCartStore("t-1", safeStorage(() => full));
  store.getState().dispatch({ type: "added", product: mug }); // does not throw
  assert.equal(selectItemCount(store.getState()), 1); // kept in memory, unsaved
});
