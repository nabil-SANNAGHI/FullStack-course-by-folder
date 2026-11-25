// file: examples/2.10/order-search-profiled.tsx
import { cleanup, type } from "./dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; customer: string; totalCents: number };

// 2,000 deterministic orders: same data on every run, money in integer cents.
const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const orders: Order[] = Array.from({ length: 2000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  customer: customers[i % customers.length] ?? "unknown",
  totalCents: 1000 + ((i * 7919) % 90000),
}));

const log = createRenderLog();

function OrderRow({ order }: { order: Order }) {
  return (
    <tr>
      <td>{order.id}</td>
      <td>{order.customer}</td>
      <td>{(order.totalCents / 100).toFixed(2)}</td>
    </tr>
  );
}

function OrderList({ items }: { items: Order[] }) {
  return (
    <table>
      <tbody>
        {items.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </tbody>
    </table>
  );
}

function OrderHistory() {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const visible = orders.filter((o) => o.customer.toLowerCase().includes(q));
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <Profiler id="list" onRender={log.onRender}>
        <OrderList items={visible} />
      </Profiler>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <Profiler id="history" onRender={log.onRender}>
      <OrderHistory />
    </Profiler>,
  ),
);
const rows = () => container.querySelectorAll("tr").length;
console.log(`mount       ${log.lines().join(" ")}, rows ${rows()}`);
const input = container.querySelector("input");
if (input === null) throw new Error("not rendered");
for (const text of ["m", "ma", "mar"]) {
  log.clear();
  await act(() => type(input, text));
  console.log(`typed ${text.padEnd(5)} ${log.lines().join(" ")}, rows ${rows()}`);
}
await act(() => root.unmount());
await cleanup();
