// file: examples/2.6/invalidate-orders.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const keys = {
  all: (tenantId: string) => ["tenants", tenantId] as const,
  orders: (tenantId: string) => [...keys.all(tenantId), "orders"] as const,
  products: (tenantId: string) => [...keys.all(tenantId), "products"] as const,
};

const api = createFakeApi({ latencyMs: 20 });
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } }, // fresh for 30 s
});

function Orders({ tenantId }: { tenantId: string }) {
  const { data } = useQuery({
    queryKey: keys.orders(tenantId),
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  });
  return <p>{tenantId}: {data?.map((o) => o.id).join(" ")}</p>;
}

function Products({ tenantId }: { tenantId: string }) {
  const { data } = useQuery({
    queryKey: keys.products(tenantId),
    queryFn: ({ signal }) => api.getProducts(tenantId, signal),
  });
  return <p>{data?.length} products</p>;
}

// The "Place order" handler: write, then mark this tenant's cached entries stale.
// (Section 2.6.5 turns this into a mutation.)
async function placeOrder(exact: boolean) {
  await api.placeOrder("acme-us", { customer: "Grace", productId: "mug", quantity: 1 });
  await queryClient.invalidateQueries({ queryKey: keys.all("acme-us"), exact });
}

const container = document.createElement("div");
const root = createRoot(container);
function report(label: string) {
  const screen = [...container.querySelectorAll("p")].map((p) => p.textContent);
  console.log(`${label}\n  ${screen.join(" | ")}\n  calls: ${api.log.join(", ")}`);
  api.log.length = 0;
}

await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <Orders tenantId="acme-us" />
      <Products tenantId="acme-us" />
      <Orders tenantId="acme-jp" />
    </QueryClientProvider>,
  ),
);
await act(() => sleep(60));
report("first load");
await act(() => placeOrder(true));
await act(() => sleep(10)); // let React render what the cache now holds
report("placed A-1003, invalidated [tenants, acme-us] with exact: true");
await act(() => placeOrder(false));
await act(() => sleep(10));
report("placed A-1004, invalidated the prefix [tenants, acme-us]");

await act(() => root.unmount());
queryClient.clear();
await cleanup();
