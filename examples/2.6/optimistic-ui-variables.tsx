// file: examples/2.6/optimistic-ui-variables.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type OrderInput } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;
const api = createFakeApi({ latencyMs: 20 });
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function Orders() {
  const orders = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const placeOrder = useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ordersKey }),
  });
  const rows = orders.data?.map((o) => o.customer) ?? [];
  // No cache write: while pending, render the variables as an extra row.
  if (placeOrder.isPending) rows.push(`${placeOrder.variables.customer} (saving)`);
  console.log(`  ${placeOrder.status}: ${rows.join(", ") || "none"}`);
  return (
    <button onClick={() => placeOrder.mutate({ customer: "Grace", productId: "mug",
      quantity: 1 })}>Place order</button>
  );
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
await act(() => container.querySelector("button")!.click());
await act(() => sleep(100));
await act(() => root.unmount());
queryClient.clear();
await cleanup();
