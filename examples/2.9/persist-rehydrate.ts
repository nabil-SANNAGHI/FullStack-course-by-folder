// file: examples/2.9/persist-rehydrate.ts
import { cleanup } from "./dom.ts";
import { createStore } from "zustand/vanilla";
import { persist } from "zustand/middleware";
import { cartKey, createCartStore, type SavedCart } from "./tenant-cart-store.ts";

// (a) Bad data under the key: corrupt JSON, then valid JSON that fails the guard.
const bad = {
  corrupt: '{"state":{"lines":[{"sku":',
  tampered: '{"state":{"lines":[{"sku":"LAMP-01","priceCents":900,"quantity":-5}]}}',
};
for (const [label, raw] of Object.entries(bad)) {
  localStorage.setItem(cartKey("us"), raw);
  const store = createCartStore("us");
  const lines = store.getState().lines.length;
  console.log(`${label}: lines ${lines}, hasHydrated ${store.persist.hasHydrated()}`);
}

// onRehydrateStorage: called before rehydration; the function it returns runs after
// it, with the error when one happened (merge never saw the corrupt value).
localStorage.setItem(cartKey("us"), bad.corrupt);
createStore<SavedCart>()(
  persist((): SavedCart => ({ lines: [] }), {
    name: cartKey("us"),
    onRehydrateStorage: () => (_state, error) => {
      if (error instanceof Error) console.log(`onRehydrateStorage: ${error.name}`);
    },
  }),
);

// (b) The shape changed: version 1 saved `compact`, version 2 calls it `compactLines`.
type PrefsV2 = { compactLines: boolean };
const createPrefs = (migrate?: (old: unknown, version: number) => PrefsV2) =>
  createStore<PrefsV2>()(
    persist((): PrefsV2 => ({ compactLines: false }), {
      name: "acme:prefs",
      version: 2,
      migrate, // without it, a version-1 value is ignored
    }),
  );
const savedV1 = '{"state":{"compact":true},"version":1}';

localStorage.setItem("acme:prefs", savedV1);
console.log(`no migrate:   compactLines ${createPrefs().getState().compactLines}`);

localStorage.setItem("acme:prefs", savedV1);
const migrated = createPrefs((old, version) => {
  const compact = version === 1 && typeof old === "object" && old !== null &&
    "compact" in old && old.compact === true;
  return { compactLines: compact };
});
console.log(`with migrate: compactLines ${migrated.getState().compactLines}`);
console.log(`saved now:    ${localStorage.getItem("acme:prefs")}`);
await cleanup();
