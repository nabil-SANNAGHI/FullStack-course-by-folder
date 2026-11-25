// file: examples/2.9/solutions/ex-cart-migration.ts
// Self-contained copies of Section 2.4.7's cart shape and guard (no acme-orders import).
import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

export type CartLine = {
  productId: string;
  name: string;
  unitPrice: { amountMinor: number; currency: string };
  quantity: number;
};
export type CartState = { lines: CartLine[] };
type CartStore = CartState & { add: (line: CartLine) => void };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

function isCartLine(v: unknown): v is CartLine {
  if (!isRecord(v) || !isRecord(v.unitPrice)) return false;
  const { productId, name, quantity, unitPrice } = v;
  return typeof productId === "string" && typeof name === "string" &&
    typeof quantity === "number" && Number.isInteger(quantity) &&
    quantity >= 1 && quantity <= 99 &&
    Number.isSafeInteger(unitPrice.amountMinor) && typeof unitPrice.currency === "string";
}

export function isCartState(v: unknown): v is CartState {
  return isRecord(v) && Array.isArray(v.lines) && v.lines.every(isCartLine);
}

export const v1Key = (tenantId: string) => `acme-orders:cart:${tenantId}:v1`;
export const v2Key = (tenantId: string) => `acme-orders:cart:${tenantId}:v2`;

// localStorage's methods: synchronous, unlike StateStorage's getItem (may be a promise).
type SyncStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// persist reads only its own key, so the fallback to the old key lives in getItem.
export function migratingStorage(tenantId: string, storage: SyncStorage): SyncStorage {
  return {
    getItem(name) {
      const current = storage.getItem(name);
      if (current !== null || name !== v2Key(tenantId)) return current; // v2 wins
      const old = storage.getItem(v1Key(tenantId));
      if (old === null) return null; // nothing saved at all
      storage.removeItem(v1Key(tenantId)); // migrate once, valid or not
      let parsed: unknown;
      try {
        parsed = JSON.parse(old);
      } catch {
        return null; // corrupt v1: start empty
      }
      if (!isCartState(parsed)) return null;
      const envelope = JSON.stringify({ state: { lines: parsed.lines }, version: 0 });
      storage.setItem(name, envelope); // saved in the new format right away
      return envelope;
    },
    setItem: (name, value) => storage.setItem(name, value),
    removeItem: (name) => storage.removeItem(name),
  };
}

export function createCartStore(tenantId: string, getStorage: () => SyncStorage) {
  return createStore<CartStore>()(
    persist(
      (set) => ({
        lines: [],
        add: (line) => set((s) => ({ lines: [...s.lines, line] })),
      }),
      {
        name: v2Key(tenantId),
        storage: createJSONStorage(() => migratingStorage(tenantId, getStorage())),
        partialize: (s): CartState => ({ lines: s.lines }),
        merge: (persisted, current) =>
          isCartState(persisted) ? { ...current, lines: persisted.lines } : current,
      },
    ),
  );
}
