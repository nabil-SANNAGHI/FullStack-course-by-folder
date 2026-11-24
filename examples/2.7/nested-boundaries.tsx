// file: examples/2.7/nested-boundaries.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, use, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const fast = createFakeApi({ latencyMs: 50 }); // products answer after 50 ms
const slow = createFakeApi({ latencyMs: 150 }); // orders answer after 150 ms

function Header() {
  const products = use(cached("products", () => fast.getProducts("acme-us")));
  return <h1>acme-us: {products.length} products</h1>;
}

function OrderList() {
  const orders = use(cached("orders", () => slow.getOrders("acme-us")));
  return <ul>{orders.map((o) => <li key={o.id}>{o.id}</li>)}</ul>;
}

// (a) One boundary around both: they appear together.
const oneBoundary = (
  <Suspense fallback={<p>loading page</p>}>
    <Header />
    <OrderList />
  </Suspense>
);

// (b) A nested boundary around the slow part: the header appears first.
const nested = (
  <Suspense fallback={<p>loading page</p>}>
    <Header />
    <Suspense fallback={<p>loading orders</p>}>
      <OrderList />
    </Suspense>
  </Suspense>
);

async function show(label: string, page: ReactNode) {
  console.log(label);
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(page));
  for (const ms of [0, 100, 200]) {
    if (ms > 0) await act(() => sleep(100));
    console.log(`  ${ms} ms: ${container.innerHTML}`);
  }
  await act(() => root.unmount());
  clearCache(); // the next layout starts with no data
}

await show("one boundary", oneBoundary);
await show("nested boundary", nested);
await cleanup();
