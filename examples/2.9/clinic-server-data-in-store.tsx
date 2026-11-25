// file: examples/2.9/clinic-server-data-in-store.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { create } from "zustand";

// A tiny fake server: the order ids it holds, behind a 10 ms fetch.
const server = ["A-1001", "A-1002"];
const fetchOrders = () => sleep(10).then(() => [...server]);
const ordersQuery = { queryKey: ["orders"], queryFn: fetchOrders };
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

// Broken: a copy of server data in a client store, loaded once "for convenience".
const useOrderStore = create<{ orders: string[]; load: () => Promise<void> }>()(
  (set) => ({
    orders: [],
    load: async () => set({ orders: await queryClient.fetchQuery(ordersQuery) }),
  }),
);
// Fixed: the store keeps client state only (which row is selected).
const useSelection = create<{ selectedId: string | null }>()(() => ({
  selectedId: "A-1001",
}));

function Header() {
  const { data } = useQuery(ordersQuery); // reads the cache
  return <p>{data?.length ?? 0} orders</p>;
}
function BrokenList() {
  return <p>{useOrderStore((s) => s.orders).join(" ")}</p>;
}
function FixedList() {
  const { data } = useQuery(ordersQuery);
  const selectedId = useSelection((s) => s.selectedId);
  return <p>{data?.map((id) => (id === selectedId ? `[${id}]` : id)).join(" ")}</p>;
}

for (const [title, List] of [["broken", BrokenList], ["fixed", FixedList]] as const) {
  server.length = 2;
  queryClient.clear();
  if (title === "broken") await useOrderStore.getState().load();
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Header />
        <List />
      </QueryClientProvider>,
    ),
  );
  await act(() => sleep(30));
  server.push("A-1003"); // an order placed elsewhere, then:
  await act(() => queryClient.invalidateQueries({ queryKey: ["orders"] }));
  await act(() => sleep(30));
  const cache = queryClient.getQueryData<string[]>(["orders"])?.length;
  const copy = useOrderStore.getState().orders.length;
  const stored = title === "broken" ? `store copy ${copy} orders, ` : "";
  console.log(`${title}: ${stored}query cache ${cache} orders`);
  const screen = [...container.querySelectorAll("p")].map((p) => p.textContent);
  console.log(`  screen: ${screen.join(" | ")}`);
  await act(() => root.unmount());
  container.remove();
}
queryClient.clear();
await cleanup();
