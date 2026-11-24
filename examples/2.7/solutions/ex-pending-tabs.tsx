// file: examples/2.7/solutions/ex-pending-tabs.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, Suspense, use, useState, useTransition } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";
import { cached, clearCache } from "../promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });

function OrdersTab() {
  const orders = use(cached("orders acme-us", () => api.getOrders("acme-us")));
  return <p>{orders.length} orders</p>;
}

function ProductsTab() {
  const products = use(cached("products acme-us", () => api.getProducts("acme-us")));
  return <p>{products.length} products</p>;
}

type Tab = "orders" | "products";

function Tabs() {
  const [tab, setTab] = useState<Tab>("orders");
  const [isPending, startTransition] = useTransition();
  // A transition keeps the revealed tab on screen instead of the fallback.
  const open = (next: Tab) => startTransition(() => setTab(next));
  return (
    <>
      <button onClick={() => open("products")}>Products</button>
      <section>
        {isPending && <i>Loading...</i>}
        <Suspense fallback={<p>loading tab</p>}>
          {tab === "orders" ? <OrdersTab /> : <ProductsTab />}
        </Suspense>
      </section>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
const region = () => container.querySelector("section")?.innerHTML;
await act(() => root.render(<Tabs />)); // no <StrictMode>
await act(() => sleep(100));
console.log(`shown:   ${region()}`);
await act(() => container.querySelector("button")?.click());
console.log(`clicked: ${region()}`);
await act(() => sleep(100));
console.log(`loaded:  ${region()}`);
await act(() => root.unmount());
clearCache();
await cleanup();
