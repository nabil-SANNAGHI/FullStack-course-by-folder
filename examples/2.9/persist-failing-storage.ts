// file: examples/2.9/persist-failing-storage.ts
import { cleanup } from "./dom.ts";
import type { StateStorage } from "zustand/middleware";
import { safeStorage } from "./safe-storage.ts";
import { createCartStore } from "./tenant-cart-store.ts";

// A fake storage that is full: every write throws, as a real one does at its quota.
const fullStorage: StateStorage<void> = {
  getItem: () => null,
  setItem: () => {
    throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
  },
  removeItem: () => {},
};
const lamp = { type: "added", sku: "LAMP-01", priceCents: 900 } as const;

function tryAdd(label: string, storage: StateStorage<void>) {
  const store = createCartStore("us", () => storage);
  try {
    store.getState().dispatch(lamp); // what a click handler would call
    console.log(`${label}: no error`);
  } catch (error) {
    console.log(`${label}: threw ${error instanceof Error ? error.name : String(error)}`);
  }
  console.log(`${label}: lines in memory ${store.getState().lines.length}`);
}

tryAdd("full storage", fullStorage);
tryAdd("wrapped     ", safeStorage(() => fullStorage));

// A storage getter that throws (storage disabled by the browser's settings).
const disabled = createCartStore("us", () => {
  throw new DOMException("The operation is insecure.", "SecurityError");
});
disabled.getState().dispatch(lamp); // logs a warning instead of throwing
console.log(`disabled: lines in memory ${disabled.getState().lines.length}`);
await cleanup();
