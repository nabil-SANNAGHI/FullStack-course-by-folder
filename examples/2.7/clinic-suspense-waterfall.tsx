// file: examples/2.7/clinic-suspense-waterfall.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useSuspenseQueries, useSuspenseQuery,
} from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 100 });
let start = 0;
// The debugging log: each request's start time, rounded down to 50 ms.
function logged<T>(name: string, load: () => Promise<T>): Promise<T> {
  const ms = Math.floor((performance.now() - start) / 50) * 50;
  console.log(`  ${ms} ms start ${name}`);
  return load();
}
const orderQuery = {
  queryKey: ["tenants", "acme-us", "orders", "detail", "A-1001"],
  queryFn: () => logged("order", () => api.getOrder("acme-us", "A-1001")),
};
const productsQuery = {
  queryKey: ["tenants", "acme-us", "products"],
  queryFn: () => logged("products", () => api.getProducts("acme-us")),
};

// Broken: the first call suspends, so the second does not run until the first is done.
function BrokenDetails() {
  const { data: order } = useSuspenseQuery(orderQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  return <p>{order.id}: {products.length} products</p>;
}

// Fixed: both queries are started in one call, then React waits for both.
function FixedDetails() {
  const [{ data: order }, { data: products }] = useSuspenseQueries({
    queries: [orderQuery, productsQuery],
  });
  return <p>{order.id}: {products.length} products</p>;
}

for (const Details of [BrokenDetails, FixedDetails] as ComponentType[]) {
  console.log(Details.name);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  start = performance.now();
  await act(() => root.render(
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<p>Loading...</p>}>
        <Details />
      </Suspense>
    </QueryClientProvider>,
  ));
  // Small act steps, so React retries soon after each response, as in a browser.
  for (let step = 1; step <= 30; step++) {
    await act(() => sleep(10));
    if (step % 15 !== 0) continue;
    console.log(`  ${step * 10} ms screen: ${container.textContent}`);
  }
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
