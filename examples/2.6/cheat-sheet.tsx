// file: examples/2.6/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup, sleep } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient, QueryClientProvider, queryOptions, useMutation, useQuery, useQueryClient,
} from "@tanstack/react-query";
import { createFakeApi, type Order, type OrderInput } from "./fake-api.ts";

const api = createFakeApi({ latencyMs: 50 }); // server state lives here, not in React

// One QueryClient (one cache) per app, at module level; one per test. Never in render.
// retry: false for tests and examples; browsers retry failed queries 3 times.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

// Key factory: every key starts with the tenant and holds every input of its queryFn.
const keys = {
  all: (tenantId: string) => ["tenants", tenantId] as const,
  orders: (tenantId: string) => [...keys.all(tenantId), "orders"] as const,
  order: (tenantId: string, id: string) => [...keys.orders(tenantId), id] as const,
  products: (tenantId: string) => [...keys.all(tenantId), "products"] as const,
};

// queryOptions keeps key, function and staleTime together; pass `signal` on (aborts).
// staleTime per kind of data: the catalog rarely changes, orders often.
const ordersQuery = (tenantId: string) => queryOptions({
  queryKey: keys.orders(tenantId),
  queryFn: ({ signal }) => api.getOrders(tenantId, signal),
  staleTime: 10_000,
});
const orderQuery = (tenantId: string, id: string) => queryOptions({
  queryKey: keys.order(tenantId, id),
  queryFn: ({ signal }) => api.getOrder(tenantId, id, signal),
  staleTime: 10_000, // shared by the prefetch and the reader
});
const productsQuery = (tenantId: string) => queryOptions({
  queryKey: keys.products(tenantId),
  queryFn: ({ signal }) => api.getProducts(tenantId, signal),
  staleTime: 5 * 60_000,
});

// Two readers of one key share one request (deduplication).
function Badge({ tenantId }: { tenantId: string }) {
  const { data } = useQuery(ordersQuery(tenantId));
  return <p>{data?.length ?? "..."} orders</p>;
}

// Siblings, not an early return in a parent: their queries start together.
function Products({ tenantId }: { tenantId: string }) {
  const products = useQuery(productsQuery(tenantId));
  if (products.status !== "success") return <p>{products.status}</p>; // narrow first
  return <p>{products.data.map((p) => p.name).join(", ")}</p>;
}

// Mutation, the cache way: cancel, snapshot, write a new array, roll back, invalidate.
function usePlaceOrder(tenantId: string) {
  const key = keys.orders(tenantId);
  return useMutation({
    mutationFn: (input: OrderInput) => api.placeOrder(tenantId, input), // not retried
    onMutate: async (input, { client }) => {
      await client.cancelQueries({ queryKey: key }); // no older refetch may land on top
      const snapshot = client.getQueryData<Order[]>(key);
      const saving: Order = { id: "saving...", ...input, totalMinor: 0,
        status: "placed" }; // display only: the server computes the total
      client.setQueryData<Order[]>(key, (old = []) => [...old, saving]); // never push
      return { snapshot }; // reaches the other callbacks as onMutateResult
    },
    onError: (_error, _input, onMutateResult, { client }) =>
      client.setQueryData(key, onMutateResult?.snapshot), // roll back
    // Returned promise is awaited: pending until the list is refetched.
    onSettled: (_data, _error, _input, _result, { client }) =>
      client.invalidateQueries({ queryKey: keys.all(tenantId) }), // prefix match
  });
}

function OrderTable({ tenantId, onOpen }: {
  tenantId: string; onOpen: (id: string) => void;
}) {
  const client = useQueryClient();
  const orders = useQuery(ordersQuery(tenantId));
  const placeOrder = usePlaceOrder(tenantId);
  if (orders.status !== "success") return <p>{orders.status}</p>;
  // Prefetch on intent; nobody awaits it, so swallow its error (the reader reports).
  const prefetch = (id: string) =>
    void client.query(orderQuery(tenantId, id)).catch(() => {});
  return (
    <div>
      {orders.data.map((o) => (
        <button key={o.id} onMouseEnter={() => prefetch(o.id)}
          onFocus={() => prefetch(o.id)} onClick={() => onOpen(o.id)}>{o.id}</button>
      ))}
      <button disabled={placeOrder.isPending} // two fast clicks would place two orders
        onClick={() => placeOrder.mutate({ customer: "Grace", productId: "mug",
          quantity: 1 })}>Place order</button>
      <p>mutation: {placeOrder.status}</p>
    </div>
  );
}

// Dependent query: waits, with no request, until the id it needs exists.
function OrderDetail({ tenantId, id }: { tenantId: string; id: string | null }) {
  const detail = useQuery({ ...orderQuery(tenantId, id ?? ""), enabled: id !== null });
  const state = `${detail.status}/${detail.fetchStatus}`;
  return <p>detail: {detail.data?.customer ?? state}</p>;
}

function Page({ tenantId }: { tenantId: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      <Badge tenantId={tenantId} />
      <OrderTable tenantId={tenantId} onOpen={setOpenId} />
      <Products tenantId={tenantId} />
      <OrderDetail tenantId={tenantId} id={openId} />
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
function report(label: string) {
  const text = (selector: string) =>
    [...container.querySelectorAll(selector)].map((e) => e.textContent).join(" | ");
  console.log(`${label}\n  ${text("p")}\n  buttons: ${text("button") || "none"}`);
  const calls = api.log.map((call) => call.replace(" acme-us", "")); // one tenant here
  console.log(`  calls (acme-us): ${calls.join(", ") || "none"}`);
  api.log.length = 0;
}
const button = (text: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === text)!;

// No <StrictMode>, so request counts are not doubled.
await act(() => root.render(
  <QueryClientProvider client={queryClient}>
    <Page tenantId="acme-us" />
  </QueryClientProvider>,
));
report("first render");
await act(() => sleep(80));
report("after 80 ms");
const row = button("A-1002"); // React's onMouseEnter listens to "mouseover"
await act(() => row.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
await act(() => sleep(80));
await act(() => row.click());
report("hover, then click A-1002");
await act(() => button("Place order").click());
await act(() => sleep(10)); // the write takes 50 ms
report("place order, 10 ms later");
await act(() => sleep(150));
report("after the write and the refetch");
api.failNext(1);
await act(() => button("Place order").click());
await act(() => sleep(150));
report("a failed write");
await act(() => root.unmount());
queryClient.clear(); // drops entries and their gcTime timers; also on sign-out
await cleanup();
