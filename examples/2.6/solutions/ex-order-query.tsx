// file: examples/2.6/solutions/ex-order-query.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useQuery,
} from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi({ latencyMs: 20 });

// One place builds every orders key, so the tenant id is never forgotten.
const orderKeys = {
  all: (tenantId: string) => ["tenants", tenantId, "orders"] as const,
  detail: (tenantId: string, orderId: string) =>
    [...orderKeys.all(tenantId), orderId] as const,
};

function orderQuery(tenantId: string, orderId: string) {
  return queryOptions({
    queryKey: orderKeys.detail(tenantId, orderId),
    queryFn: ({ signal }) => api.getOrder(tenantId, orderId, signal),
  });
}

function OrderCustomer({ orderId }: { orderId: string }) {
  const { data } = useQuery(orderQuery("acme-us", orderId));
  return <p>{data?.customer ?? "..."}</p>;
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <OrderCustomer orderId="A-1001" />
      <OrderCustomer orderId="A-1002" />
      <OrderCustomer orderId="A-1001" />
    </QueryClientProvider>,
  ),
); // no <StrictMode>, so requests are not doubled
await act(() => sleep(60));
console.log(`screen: ${[...container.querySelectorAll("p")].map((p) => p.textContent)}`);
console.log(`requests: ${api.calls} (${api.log.join(", ")})`);
await act(() => root.unmount());
queryClient.clear(); // drop gcTime timers so the process exits now
await cleanup();
