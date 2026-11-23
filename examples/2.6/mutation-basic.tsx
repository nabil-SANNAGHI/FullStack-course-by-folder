// file: examples/2.6/mutation-basic.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type OrderInput } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;
const grace: OrderInput = { customer: "Grace", productId: "mug", quantity: 1 };

function Orders({ api, guard }: { api: FakeApi; guard: boolean }) {
  const orders = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const placeOrder = useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    // Returning the promise keeps the mutation pending until the refetch settles.
    onSettled: (_data, _error, _input, _onMutateResult, context) =>
      context.client.invalidateQueries({ queryKey: ordersKey }),
  });
  const ids = orders.data?.map((o) => o.id).join(" ") ?? "none";
  console.log(`  render: mutation ${placeOrder.status}, orders: ${ids}`);
  return (
    <button
      disabled={guard && placeOrder.isPending} // the client-side double-submit guard
      onClick={() => placeOrder.mutate(grace)}
    >
      Place order
    </button>
  );
}

for (const guard of [false, true]) {
  console.log(`disabled while pending: ${guard}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Orders api={api} guard={guard} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(60));
  const button = container.querySelector("button")!;
  console.log(" two quick clicks");
  await act(() => button.click());
  await act(() => sleep(5)); // a fast double click: the request takes 20 ms
  await act(() => button.click());
  await act(() => sleep(100));
  const count = (call: string) => api.log.filter((c) => c.startsWith(call)).length;
  console.log(` placeOrder: ${count("placeOrder")}, getOrders: ${count("getOrders")}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
