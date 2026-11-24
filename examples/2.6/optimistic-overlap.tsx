// file: examples/2.6/optimistic-overlap.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";
import { createFakeApi, type FakeApi, type Order, type OrderInput } from "./fake-api.ts";

const ordersKey = ["tenants", "acme-us", "orders"] as const;
type Rollback =
  | "restore snapshot"
  | "restore snapshot, one scope"
  | "remove own row"
  | "remove own row, last one refetches";

function usePlaceOrder(api: FakeApi, rollback: Rollback) {
  return useMutation({
    mutationKey: ordersKey,
    scope: rollback === "restore snapshot, one scope" ? { id: "orders" } : undefined,
    mutationFn: (input: OrderInput) => api.placeOrder("acme-us", input),
    onMutate: async (input, { client }) => {
      await client.cancelQueries({ queryKey: ordersKey });
      const snapshot = client.getQueryData<Order[]>(ordersKey);
      const saving: Order = {
        id: `saving-${input.customer}`, ...input, totalMinor: 0, status: "placed",
      };
      client.setQueryData<Order[]>(ordersKey, (old = []) => [...old, saving]);
      console.log(` ${input.customer} optimistic: ${ids(client)}`);
      return { snapshot };
    },
    onError: (_error, input, onMutateResult, { client }) => {
      if (rollback.startsWith("remove own row")) {
        client.setQueryData<Order[]>(ordersKey, (old = []) =>
          old.filter((o) => o.id !== `saving-${input.customer}`));
      } else {
        client.setQueryData(ordersKey, onMutateResult?.snapshot); // the whole list
      }
      console.log(` ${input.customer} failed, rolled back: ${ids(client)}`);
    },
    onSuccess: (_order, input, _onMutateResult, { client }) => {
      console.log(` ${input.customer} saved, list before its refetch: ${ids(client)}`);
    },
    onSettled: (_data, _error, _input, _onMutateResult, { client }) => {
      // Skip the refetch while another order of this key is still pending.
      const others = client.isMutating({ mutationKey: ordersKey }) > 1;
      if (rollback === "remove own row, last one refetches" && others) return;
      return client.invalidateQueries({ queryKey: ordersKey });
    },
  });
}

function ids(client: QueryClient): string {
  return client.getQueryData<Order[]>(ordersKey)?.map((o) => o.id).join(" ") ?? "";
}

function Orders({ api, rollback }: { api: FakeApi; rollback: Rollback }) {
  const orders = useQuery({
    queryKey: ordersKey,
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  const grace = usePlaceOrder(api, rollback);
  const hopper = usePlaceOrder(api, rollback);
  const order = (customer: string) => ({ customer, productId: "mug", quantity: 1 });
  return (
    <>
      <p>{orders.data?.map((o) => o.id).join(" ")}</p>
      <button onClick={() => grace.mutate(order("Grace"))}>Grace</button>
      <button onClick={() => hopper.mutate(order("Hopper"))}>Hopper</button>
    </>
  );
}

const rollbacks: Rollback[] = [
  "restore snapshot", "restore snapshot, one scope",
  "remove own row", "remove own row, last one refetches",
];
for (const rollback of rollbacks) {
  console.log(`rollback: ${rollback}`);
  const api = createFakeApi({ latencyMs: 20 });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Orders api={api} rollback={rollback} />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(60));
  const [graceButton, hopperButton] = container.querySelectorAll("button");
  api.failNext(1); // Grace's write fails after 20 ms
  await act(() => graceButton!.click());
  api.latencyMs = 120; // Hopper's write succeeds, but takes 120 ms
  await act(() => hopperButton!.click());
  api.latencyMs = 20; // later calls take 20 ms
  await act(() => sleep(300));
  const reads = api.log.filter((call) => call.startsWith("getOrders")).length;
  console.log(` end: ${container.querySelector("p")!.textContent}, getOrders: ${reads}`);
  await act(() => root.unmount());
  queryClient.clear();
}
await cleanup();
