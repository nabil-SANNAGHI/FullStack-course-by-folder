// file: examples/2.6/quiz/q5-prefix.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 20 });
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
});

function OrderList() {
  useQuery({
    queryKey: ["tenants", "acme-us", "orders"],
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return null;
}

function OrderDetail() {
  useQuery({
    queryKey: ["tenants", "acme-us", "orders", "A-1001"],
    queryFn: ({ signal }) => api.getOrder("acme-us", "A-1001", signal),
  });
  return null;
}

function ProductList() {
  useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  return null;
}

const root = createRoot(document.createElement("div"));
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <OrderList />
      <OrderDetail />
      <ProductList />
    </QueryClientProvider>,
  ),
); // no <StrictMode>
await act(() => sleep(60));
api.log.length = 0; // forget the first load
await act(() =>
  queryClient.invalidateQueries({ queryKey: ["tenants", "acme-us", "orders"] }),
);
console.log(`refetched: ${api.log.join(", ") || "nothing"}`);
await act(() => root.unmount());
queryClient.clear();
await cleanup();
