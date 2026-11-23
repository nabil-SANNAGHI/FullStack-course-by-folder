// file: examples/2.6/early-return.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery,
} from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 100 });
let startedAt = 0;
const ms = () => Math.round((performance.now() - startedAt) / 50) * 50; // raw times vary

const ordersQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "orders"],
  queryFn: ({ signal }) => {
    console.log(`  ${ms()} ms: start orders`);
    return api.getOrders("acme-us", signal);
  },
});
const productsQuery = queryOptions({
  queryKey: ["tenants", "acme-us", "products"],
  queryFn: ({ signal }) => {
    console.log(`  ${ms()} ms: start products`);
    return api.getProducts("acme-us", signal);
  },
});

function ProductsPanel() {
  const { data } = useQuery(productsQuery); // needs nothing from the orders
  return <p>{data ? `${data.length} products` : "Loading products"}</p>;
}

// Broken: the spinner return hides ProductsPanel until the orders arrive.
function DashboardBroken() {
  const orders = useQuery(ordersQuery);
  if (orders.isPending) return <p>Loading...</p>;
  return (
    <>
      <p>{orders.data?.length} orders</p>
      <ProductsPanel />
    </>
  );
}

// Fixed: the loading state is local to the part that needs the orders.
function DashboardFixed() {
  const orders = useQuery(ordersQuery);
  return (
    <>
      <p>{orders.isPending ? "Loading orders" : `${orders.data?.length} orders`}</p>
      <ProductsPanel />
    </>
  );
}

const pages: Record<string, () => ReactNode> = {
  "early return": () => <DashboardBroken />,
  "local loading state": () => <DashboardFixed />,
};
for (const [name, page] of Object.entries(pages)) {
  console.log(name);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  startedAt = performance.now();
  await act(() =>
    root.render(<QueryClientProvider client={queryClient}>{page()}</QueryClientProvider>),
  );
  for (const wait of [150, 100]) {
    await act(() => sleep(wait));
    const text = [...container.querySelectorAll("p")].map((p) => p.textContent);
    console.log(`  ${ms()} ms: screen: ${text.join(" | ")}`);
  }
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
