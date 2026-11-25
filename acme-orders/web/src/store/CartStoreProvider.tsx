// file: acme-orders/web/src/store/CartStoreProvider.tsx
import { createContext, use, useState } from "react";
import type { ReactNode } from "react";
import { useStore } from "zustand";
import { createCartStore } from "./cartStore.ts";
import type { CartStore, CartStoreState } from "./cartStore.ts";

// Holds the store object, which never changes: the context itself re-renders no one.
const CartStoreContext = createContext<CartStore | null>(null);

type CartStoreProviderProps = { tenantId: string; children: ReactNode };

// Give it key={tenantId}: another tenant then gets a new provider, so a new store
// that is already hydrated from that tenant's key before its first render.
export function CartStoreProvider({ tenantId, children }: CartStoreProviderProps) {
  const [store] = useState(() => createCartStore(tenantId)); // once per mount
  return <CartStoreContext value={store}>{children}</CartStoreContext>;
}

// Re-renders the caller only when the selected value changes (Object.is).
export function useCartStore<U>(selector: (state: CartStoreState) => U): U {
  const store = use(CartStoreContext);
  if (store === null) {
    throw new Error("useCartStore must be used inside <CartStoreProvider>");
  }
  return useStore(store, selector);
}

export const useCartDispatch = () => useCartStore((state) => state.dispatch);
