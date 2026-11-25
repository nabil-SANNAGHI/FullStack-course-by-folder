// file: examples/2.9/tenant-cart.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, StrictMode, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { useStore } from "zustand";
import { cartKey, createCartStore, savedSkus } from "./tenant-cart-store.ts";
import { storesCreated } from "./tenant-cart-store.ts";
import type { TenantCartStore } from "./tenant-cart-store.ts";
import { selectCount, type CartStore } from "./zustand-cart-store.ts";

// The context holds the store object, which never changes: no context re-renders.
const CartStoreContext = createContext<TenantCartStore | null>(null);

type ProviderProps = { tenantId: string; children: ReactNode };
function CartStoreProvider({ tenantId, children }: ProviderProps) {
  const [store] = useState(() => createCartStore(tenantId)); // once per mount
  return <CartStoreContext value={store}>{children}</CartStoreContext>;
}

function useCartStore<U>(selector: (state: CartStore) => U): U {
  const store = use(CartStoreContext);
  if (store === null) throw new Error("useCartStore needs a <CartStoreProvider>");
  return useStore(store, selector);
}

const log: string[] = []; // demo only: "<tenant>:<skus>" for every render
function CartView({ tenantId }: { tenantId: string }) {
  const lines = useCartStore((s) => s.lines);
  const count = useCartStore(selectCount);
  const dispatch = useCartStore((s) => s.dispatch);
  log.push(`${tenantId}:${lines.map((l) => l.sku).join("+")}`);
  const add = () => dispatch({ type: "added", sku: `${tenantId}-LAMP`, priceCents: 900 });
  return <button onClick={add}>Cart ({count})</button>;
}

function App({ tenantId }: { tenantId: string }) {
  // key: a new tenant means a new provider, so a new store (Section 2.2.5).
  return (
    <CartStoreProvider key={tenantId} tenantId={tenantId}>
      <CartView tenantId={tenantId} />
    </CartStoreProvider>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const show = (tenantId: string) =>
  act(() => root.render(<StrictMode><App tenantId={tenantId} /></StrictMode>));

const click = () => act(() => container.querySelector("button")?.click());
function report(step: string) {
  console.log(`${step.padEnd(9)} renders ${log.splice(0).join(" ")}`); // then clear
}
await show("us");
report("us");
await click();
report("add");
await show("jp"); // switch tenant
report("jp");
await click();
report("add");
await show("us"); // and back: a fresh store, already hydrated from storage
report("us again");
console.log(`screen:  ${container.textContent}`);
console.log(`stores created: ${storesCreated}`);
for (const id of ["us", "jp"]) console.log(`${cartKey(id)}: ${savedSkus(id)}`);
await act(() => root.unmount());
await cleanup();
