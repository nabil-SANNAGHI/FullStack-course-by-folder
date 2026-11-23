// file: examples/2.6/optimistic-no-cancel.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type Order, type OrderInput } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;

function Orders({ api, cancel }: { api: FakeApi; cancel: boolean }) {
  const orders = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const placeOrder = useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    onMutate: async (input, { client }) => {
      if (cancel) await client.cancelQueries({ queryKey: ordersKey });
      const snapshot = client.getQueryData<Order[]>(ordersKey);
      const saving: Order = {
        id: "saving...", ...input, totalMinor: 0, status: "placed",
      };
      client.setQueryData<Order[]>(ordersKey, (old = []) => [...old, saving]);
      return { snapshot };
    },
    onError: (_error, _input, onMutateResult, { client }) => {
      client.setQueryData(ordersKey, onMutateResult?.snapshot);
    },
    onSettled: (_data, _error, _input, _onMutateResult, { client }) =>
      client.invalidateQueries({ queryKey: ordersKey }),
  });
  const ids = orders.data?.map((o) => o.id).join(" ") ?? "none";
  console.log(`  ${placeOrder.status}: ${ids}`);
  return (
    <button onClick={() => placeOrder.mutate({ customer: "Grace", productId: "mug",
      quantity: 1 })}>Place order</button>
  );
}

for (const cancel of [false, true]) {
  console.log(`cancelQueries first: ${cancel}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Orders api={api} cancel={cancel} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(60));
  api.latencyMs = 40; // a background refetch starts (as on window focus): 40 ms
  void queryClient.invalidateQueries({ queryKey: ordersKey });
  api.latencyMs = 80; // the write is slower: 80 ms
  await act(() => container.querySelector("button")!.click());
  await act(() => sleep(200));
  console.log(` calls: ${api.log.join(", ")}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
