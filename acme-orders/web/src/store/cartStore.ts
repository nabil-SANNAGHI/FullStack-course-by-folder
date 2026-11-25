// file: acme-orders/web/src/store/cartStore.ts
import { createJSONStorage, persist } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { cartReducer, initialCart, isCartState } from "../cart/cartReducer.ts";
import type { CartAction, CartState } from "../cart/cartReducer.ts";
import { safeLocalStorage } from "./storage.ts";

export type CartStoreState = CartState & { dispatch: (action: CartAction) => void };

// The persist envelope ({ state, version }) is a new format, hence :v2. Carts saved
// by :v1 builds (Section 2.4.7) are not read.
export const cartKey = (tenantId: string) => `acme-orders:cart:${tenantId}:v2`;

// One store per tenant, never one shared store with a swapped key (Section 2.9.5).
export function createCartStore(
  tenantId: string,
  storage: StateStorage = safeLocalStorage, // tests pass a fake
) {
  return createStore<CartStoreState>()(
    persist(
      (set) => ({
        ...initialCart,
        // The reducer stays the pure core. Returning the same state object (a rejected
        // action) makes Zustand skip the update: no listener runs, nothing re-renders.
        dispatch: (action) => set((state) => cartReducer(state, action)),
      }),
      {
        name: cartKey(tenantId),
        storage: createJSONStorage(() => storage),
        partialize: ({ lines }): CartState => ({ lines }), // data only, no dispatch
        // Storage is untrusted input: keep what was saved only if the guard accepts it.
        merge: (persisted, current) =>
          isCartState(persisted) ? { ...current, lines: persisted.lines } : current,
      },
    ),
  );
}

export type CartStore = ReturnType<typeof createCartStore>;

// Selectors return stored values or primitives, so they never loop (Section 2.9.4).
export const selectLines = (state: CartStoreState) => state.lines;
export const selectItemCount = (state: CartStoreState) =>
  state.lines.reduce((count, line) => count + line.quantity, 0);
