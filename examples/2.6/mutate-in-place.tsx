// file: examples/2.6/mutate-in-place.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type Order } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;
const saving: Order = {
  id: "saving...", customer: "Grace", productId: "mug", quantity: 1, totalMinor: 0,
  status: "placed",
};

function Orders({ api }: { api: FakeApi }) {
  const { data } = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return <p>{data?.map((o) => o.id).join(" ")}</p>;
}

const updaters = {
  "in place": (old: Order[] = []) => {
    old.push(saving); // changes the cached array itself: same reference
    return old;
  },
  "new array": (old: Order[] = []) => [...old, saving],
};

for (const [name, updater] of Object.entries(updaters)) {
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Orders api={api} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(60));
  queryClient.setQueryData<Order[]>(ordersKey, updater);
  await act(() => sleep(10));
  const cached = queryClient.getQueryData<Order[]>(ordersKey)?.length;
  console.log(`${name}: cache has ${cached} orders, screen: ${container.textContent}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
