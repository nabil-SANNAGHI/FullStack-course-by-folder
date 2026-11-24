// file: examples/2.6/solutions/ex-mark-shipped.tsx
import { cleanup, sleep } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, useMutation, useQuery,
} from "@tanstack/react-query";

type Order = { id: string; customer: string; status: "placed" | "shipped" };

// fake-api.ts has no ship endpoint, so this file has a tiny server of its own.
const server: Order[] = [
  { id: "A-1001", customer: "Ada", status: "placed" },
  { id: "A-1002", customer: "Linus", status: "placed" },
];
const log: string[] = [];
async function call<T>(name: string, answer: () => T): Promise<T> {
  log.push(name);
  await sleep(20);
  return structuredClone(answer()); // a copy, as a network response would be
}
const getOrders = () => call("getOrders", () => server);
const getOrder = (id: string) => call(`getOrder ${id}`, () => find(id));
const shipOrder = (id: string) =>
  call(`shipOrder ${id}`, () => Object.assign(find(id), { status: "shipped" }));
function find(id: string): Order {
  const order = server.find((o) => o.id === id);
  if (order === undefined) throw new Error(`order ${id} not found`);
  return order;
}

const listKey = ["tenants", "acme-us", "orders"] as const;
const detailKey = (id: string) => [...listKey, id] as const;

function OrderPage({ id }: { id: string }) {
  const list = useQuery({ queryKey: listKey, queryFn: getOrders });
  const detail = useQuery({ queryKey: detailKey(id), queryFn: () => getOrder(id) });
  const ship = useMutation({
    mutationFn: shipOrder,
    onSuccess: (order, _id, _result, { client }) => {
      client.setQueryData(detailKey(order.id), order); // the response is the truth
      // The list summarises many orders: ask the server again. Returning the promise
      // keeps the mutation pending until the refetch settles.
      return client.invalidateQueries({ queryKey: listKey, exact: true });
    },
  });
  const row = list.data?.find((o) => o.id === id)?.status ?? "...";
  console.log(`  ${ship.status}: detail ${detail.data?.status ?? "..."}, list ${row}`);
  return (
    <button disabled={ship.isPending} onClick={() => ship.mutate(id)}>Ship</button>
  );
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(
    <QueryClientProvider client={queryClient}>
      <OrderPage id="A-1001" />
    </QueryClientProvider>,
  ),
); // no <StrictMode>
await act(() => sleep(60));
await act(() => container.querySelector("button")!.click());
await act(() => sleep(100));
console.log(`requests: ${log.join(", ")}`);
await act(() => root.unmount());
queryClient.clear();
await cleanup();
