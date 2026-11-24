// file: examples/2.6/clinic-key-values.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type Order } from "./fake-api.ts";

type Props = { api: FakeApi; customer: string };

// Broken: the filter is a function; the key holds the function itself.
function BrokenOrders({ api, customer }: Props) {
  const filter = (order: Order) => order.customer === customer;
  const { data } = useQuery({
    queryKey: ["tenants", "acme-us", "orders", filter],
    queryFn: async ({ signal }) =>
      (await api.getOrders("acme-us", signal)).filter(filter),
  });
  return <li>{customer}: {data?.map((o) => o.id).join(" ") ?? "loading"}</li>;
}

// Fixed: the key holds the plain value the function depends on.
function FixedOrders({ api, customer }: Props) {
  const { data } = useQuery({
    queryKey: ["tenants", "acme-us", "orders", { customer }],
    queryFn: async ({ signal }) =>
      (await api.getOrders("acme-us", signal)).filter((o) => o.customer === customer),
  });
  return <li>{customer}: {data?.map((o) => o.id).join(" ") ?? "loading"}</li>;
}

for (const Orders of [BrokenOrders, FixedOrders]) {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("ul");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Orders api={api} customer="Ada" />
        <Orders api={api} customer="Linus" />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(60)); // any request (20 ms) has finished
  console.log(`${Orders.name} (calls: ${api.calls})`);
  for (const item of container.querySelectorAll("li")) {
    console.log(`  ${item.textContent}`);
  }
  // Debugging: every cache entry's hashed key, data age and staleness.
  for (const query of queryClient.getQueryCache().findAll()) {
    const age = Date.now() - query.state.dataUpdatedAt < 1000 ? "< 1 s" : ">= 1 s";
    console.log(`  cache ${query.queryHash} age ${age} stale ${query.isStale()}`);
  }
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
