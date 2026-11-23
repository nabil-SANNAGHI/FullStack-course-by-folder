// file: examples/2.6/optimistic-order.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type Order, type OrderInput } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;

function usePlaceOrder(api: FakeApi) {
  return useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    onMutate: async (input, { client }) => {
      await client.cancelQueries({ queryKey: ordersKey }); // no refetch may overwrite us
      const snapshot = client.getQueryData<Order[]>(ordersKey);
      const saving: Order = {
        id: "saving...", ...input, totalMinor: 0, status: "placed", // server fills it
      };
      client.setQueryData<Order[]>(ordersKey, (old = []) => [...old, saving]);
      return { snapshot }; // becomes onMutateResult in the other callbacks
    },
    onError: (_error, _input, onMutateResult, { client }) => {
      client.setQueryData(ordersKey, onMutateResult?.snapshot); // roll back
    },
    onSettled: (_data, _error, _input, _onMutateResult, { client }) =>
      client.invalidateQueries({ queryKey: ordersKey }), // reconcile with the server
  });
}

function Orders({ api }: { api: FakeApi }) {
  const orders = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const placeOrder = usePlaceOrder(api);
  const rows = orders.data?.map((o) => `${o.id} ${o.customer}`).join(", ") ?? "none";
  const error = placeOrder.error ? `, error: ${placeOrder.error.message}` : "";
  console.log(`  ${placeOrder.status}: ${rows}${error}`);
  return (
    <button onClick={() => placeOrder.mutate({ customer: "Grace", productId: "mug",
      quantity: 1 })} disabled={placeOrder.isPending}>Place order</button>
  );
}

for (const fails of [false, true]) {
  console.log(fails ? "the API fails" : "the API succeeds");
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
  if (fails) api.failNext(1);
  await act(() => container.querySelector("button")!.click());
  await act(() => sleep(100));
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
