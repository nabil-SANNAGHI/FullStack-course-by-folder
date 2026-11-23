// file: examples/2.6/missing-invalidation.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 20 });
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
});

function Orders() {
  const { data } = useQuery({
    queryKey: ["tenants", "acme-us", "orders"], // written by hand here...
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return <p>{data?.map((o) => o.id).join(" ")}</p>;
}

async function placeOrder() {
  await api.placeOrder("acme-us", { customer: "Grace", productId: "mug", quantity: 1 });
  // ...and by hand here, with a typo: "tenant" instead of "tenants".
  await queryClient.invalidateQueries({ queryKey: ["tenant", "acme-us"] });
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <Orders />
    </QueryClientProvider>,
  ),
);
await act(() => sleep(60));
await act(() => placeOrder());
await act(() => sleep(10));
console.log(`after placing A-1003: ${container.textContent}`);
console.log(`calls: ${api.log.join(", ")}`);

// Diagnosis: list the keys that are really in the cache.
const cachedKeys = queryClient.getQueryCache().findAll().map((q) => q.queryKey);
console.log(`cached keys: ${JSON.stringify(cachedKeys)}`);

await act(() => root.unmount());
queryClient.clear();
await cleanup();
