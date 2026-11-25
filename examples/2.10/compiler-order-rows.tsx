// file: examples/2.10/compiler-order-rows.tsx
// Plain code: no memo, no useMemo, no useCallback. Run it uncompiled and compiled.
import { cleanup, type } from "./dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; customer: string; totalCents: number };

const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const orders: Order[] = Array.from({ length: 2000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  customer: customers[i % customers.length] ?? "unknown",
  totalCents: 1000 + ((i * 7919) % 90000),
}));

const log = createRenderLog();

type RowProps = { order: Order; onOpen: (id: string) => void };
function OrderRow({ order, onOpen }: RowProps) {
  return (
    <Profiler id="row" onRender={log.onRender}>
      <tr onClick={() => onOpen(order.id)}>
        <td>{order.id}</td>
        <td>{order.customer}</td>
        <td>{(order.totalCents / 100).toFixed(2)}</td>
      </tr>
    </Profiler>
  );
}

function OrderHistory() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const q = query.toLowerCase();
  const visible = orders.filter((o) => o.customer.toLowerCase().includes(q));
  const onOpen = (id: string) => setOpenId(id);
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <p>open: {openId ?? "none"}</p>
      <table>
        <tbody>
          {visible.map((order) => (
            <OrderRow key={order.id} order={order} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderHistory />));
const input = container.querySelector("input");
if (input === null) throw new Error("not rendered");
for (const text of ["m", "ma", "mar"]) {
  log.clear();
  await act(() => type(input, text));
  const rows = container.querySelectorAll("tr").length;
  console.log(`typed ${text.padEnd(4)} rows ${rows}, row renders ${log.entries.length}`);
}
log.clear();
await act(() => container.querySelector("tr")?.click());
const open = container.querySelector("p")?.textContent;
console.log(`clicked row  ${open}, row renders ${log.entries.length}`);
await act(() => root.unmount());
await cleanup();
