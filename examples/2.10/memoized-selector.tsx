// file: examples/2.10/memoized-selector.tsx
import { cleanup } from "./dom.ts";
import { act, Profiler, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; customer: string };
type OrderState = { orders: Order[]; query: string; openId: string | null };
const useOrderStore = create<OrderState>()(() => ({
  orders: [
    { id: "A-0001", customer: "Mara Lind" },
    { id: "A-0002", customer: "Mei Chen" },
    { id: "A-0003", customer: "Marco Rossi" },
  ],
  query: "",
  openId: null,
}));

const log = createRenderLog();
let calculations = 0; // demo only, as in usememo-basics.tsx

function OrderList() {
  // Select the source array and primitives; derive the filtered array here.
  const orders = useOrderStore((s) => s.orders);
  const query = useOrderStore((s) => s.query);
  const openId = useOrderStore((s) => s.openId);
  const visible = useMemo(() => {
    calculations++;
    return orders.filter((o) => o.customer.toLowerCase().includes(query));
  }, [orders, query]);
  return (
    <Profiler id="list" onRender={log.onRender}>
      <p>{visible.map((o) => (o.id === openId ? `[${o.id}]` : o.id)).join(" ")}</p>
    </Profiler>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderList />));
const steps: [string, Partial<OrderState>][] = [
  ["query mar", { query: "mar" }],
  ["openId", { openId: "A-0003" }],
];
for (const [name, change] of steps) {
  calculations = 0;
  log.clear();
  await act(() => useOrderStore.setState(change));
  const shown = container.querySelector("p")?.textContent;
  const counts = `renders ${log.entries.length}, calculations ${calculations}`;
  console.log(`${name.padEnd(9)} ${counts}: ${shown}`);
}
await act(() => root.unmount());
await cleanup();
