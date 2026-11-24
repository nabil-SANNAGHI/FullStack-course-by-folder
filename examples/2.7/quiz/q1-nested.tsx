// file: examples/2.7/quiz/q1-nested.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, Suspense, use } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "../fake-api.ts";
import { cached, clearCache } from "../promise-cache.ts";

const slow = createFakeApi({ latencyMs: 150 }); // products answer after 150 ms
const fast = createFakeApi({ latencyMs: 50 }); // orders answer after 50 ms

function Header() {
  const products = use(cached("products", () => slow.getProducts("acme-us")));
  return <h1>{products.length} products</h1>;
}

function OrderList() {
  const orders = use(cached("orders", () => fast.getOrders("acme-us")));
  return <ul>{orders.map((o) => <li key={o.id}>{o.id}</li>)}</ul>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <Suspense fallback={<p>loading page</p>}>
      <Header />
      <Suspense fallback={<p>loading orders</p>}>
        <OrderList />
      </Suspense>
    </Suspense>,
  ),
); // no <StrictMode>
await act(() => sleep(100)); // the orders promise has settled, the products one has not
console.log(`100 ms: ${container.innerHTML}`);
await act(() => root.unmount());
clearCache();
await cleanup();
