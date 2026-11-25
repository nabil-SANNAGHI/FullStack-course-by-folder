// file: examples/2.10/clinic-map-handler.tsx
// Run it uncompiled and compiled. Rows are counted with a Profiler inside OrderRow.
import { cleanup, type } from "./dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; customer: string };
const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const orders: Order[] = Array.from({ length: 200 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  customer: customers[i % customers.length] ?? "unknown",
}));
const log = createRenderLog();

function OrderRow({ order, onOpen }: { order: Order; onOpen: (id: string) => void }) {
  return (
    <Profiler id="row" onRender={log.onRender}>
      <tr onClick={() => onOpen(order.id)}>
        <td>{order.id}</td>
        <td>{order.customer}</td>
      </tr>
    </Profiler>
  );
}

function OrderHistory({ inlineInMap }: { inlineInMap: boolean }) {
  const [query, setQuery] = useState("");
  const [, setOpenId] = useState<string | null>(null);
  const visible = orders.filter((o) => o.customer.toLowerCase().includes(query));
  const onOpen = (id: string) => setOpenId(id); // fixed: one function per render
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <table>
        <tbody>
          {visible.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              // broken: a new arrow for every row on every render
              onOpen={inlineInMap ? (id) => setOpenId(id) : onOpen}
            />
          ))}
        </tbody>
      </table>
    </>
  );
}

for (const inlineInMap of [true, false]) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<OrderHistory inlineInMap={inlineInMap} />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("not rendered");
  const renders: string[] = [];
  for (const text of ["m", "ma"]) {
    log.clear();
    await act(() => type(input, text));
    const rows = container.querySelectorAll("tr").length;
    renders.push(`"${text}" ${rows} rows, ${log.entries.length} row renders`);
  }
  const label = inlineInMap ? "arrow in .map()" : "onOpen in body";
  console.log(`${label.padEnd(15)}: ${renders.join(" | ")}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
