// file: examples/2.9/tenant-cart-store.ts
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import {
  cartReducer,
  initialCart,
  MAX_QUANTITY,
  type CartStore,
  type Line,
} from "./zustand-cart-store.ts";

export type SavedCart = { lines: Line[] };

// Storage is input from outside the program (Section 2.4.7): check it before use.
export function isSavedCart(value: unknown): value is SavedCart {
  if (typeof value !== "object" || value === null || !("lines" in value)) return false;
  if (!Array.isArray(value.lines)) return false;
  const lines: unknown[] = value.lines;
  return lines.every(
    (l) =>
      typeof l === "object" &&
      l !== null &&
      "sku" in l &&
      typeof l.sku === "string" &&
      "priceCents" in l &&
      Number.isSafeInteger(l.priceCents) &&
      "quantity" in l &&
      Number.isInteger(l.quantity) &&
      typeof l.quantity === "number" &&
      l.quantity >= 1 &&
      l.quantity <= MAX_QUANTITY,
  );
}

export const cartKey = (tenantId: string) => `acme:cart:${tenantId}`;

// Demo helper: the skus saved for a tenant, read straight from localStorage.
export function savedSkus(tenantId: string): string {
  const raw = localStorage.getItem(cartKey(tenantId));
  if (raw === null) return "(nothing)";
  const saved: unknown = JSON.parse(raw);
  const state = typeof saved === "object" && saved !== null && "state" in saved;
  return state && isSavedCart(saved.state)
    ? saved.state.lines.map((l) => l.sku).join(", ") || "(empty)"
    : "(invalid)";
}

export let storesCreated = 0; // demo only

// A factory: every call builds a new store with its own storage key.
// `getStorage` is injectable so tests can pass a fake (the default is localStorage).
export function createCartStore(
  tenantId: string,
  getStorage: () => StateStorage = () => localStorage,
) {
  storesCreated += 1;
  return createStore<CartStore>()(
    persist(
      (set) => ({
        ...initialCart,
        dispatch: (action) => set((s) => cartReducer(s, action)),
      }),
      {
        name: cartKey(tenantId),
        storage: createJSONStorage(getStorage),
        version: 1,
        partialize: (s): SavedCart => ({ lines: s.lines }), // data only
        // Runs on rehydration. `persisted` is unknown: keep it only if the guard passes.
        merge: (persisted, current) =>
          isSavedCart(persisted) ? { ...current, lines: persisted.lines } : current,
      },
    ),
  );
}

export type TenantCartStore = ReturnType<typeof createCartStore>;
