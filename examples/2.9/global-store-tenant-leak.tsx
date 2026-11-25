// file: examples/2.9/global-store-tenant-leak.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cartKey, isSavedCart, savedSkus, type SavedCart } from "./tenant-cart-store.ts";
import { cartReducer, initialCart, type CartStore } from "./zustand-cart-store.ts";

// Broken: one cart for the whole page; a tenant switch only changes the storage key.
const useCart = create<CartStore>()(
  persist(
    (set) => ({ ...initialCart, dispatch: (a) => set((s) => cartReducer(s, a)) }),
    {
      name: cartKey("us"),
      version: 1,
      partialize: (s): SavedCart => ({ lines: s.lines }),
      merge: (p, current) => (isSavedCart(p) ? { ...current, lines: p.lines } : current),
    },
  ),
);

const log: string[] = []; // demo only
function Cart({ tenantId }: { tenantId: string }) {
  const lines = useCart((s) => s.lines);
  log.push(`${tenantId}:${lines.map((l) => l.sku).join("+")}`);
  useEffect(() => {
    useCart.persist.setOptions({ name: cartKey(tenantId) }); // swap the key...
    void useCart.persist.rehydrate(); // ...and reload from it
  }, [tenantId]);
  return <span>{tenantId}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Cart tenantId="us" />));
const add = (sku: string) =>
  useCart.getState().dispatch({ type: "added", sku, priceCents: 900 });
await act(() => add("us-LAMP"));
await act(() => root.render(<Cart tenantId="jp" />)); // nothing saved for jp yet
await act(() => add("jp-MUG"));
console.log(`renders: ${log.join(" ")}`);
for (const id of ["us", "jp"]) console.log(`${cartKey(id)}: ${savedSkus(id)}`);
await act(() => root.unmount());
await cleanup();
