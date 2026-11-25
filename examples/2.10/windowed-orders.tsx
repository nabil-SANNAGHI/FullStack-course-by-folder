// file: examples/2.10/windowed-orders.tsx
import { cleanup } from "./dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";
import { windowRange } from "./window-range.ts";

type Order = { id: string; customer: string; totalCents: number };
const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const orders: Order[] = Array.from({ length: 5000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  customer: customers[i % customers.length] ?? "unknown",
  totalCents: 1000 + ((i * 7919) % 90000),
}));

const ROW_HEIGHT = 32; // the CSS below uses the same constant
const VIEWPORT_HEIGHT = 320;
const rowStyle = { height: ROW_HEIGHT };
const log = createRenderLog();

function Spacer({ height }: { height: number }) {
  // A row with no data: it only takes up the height of the rows it replaces.
  return height === 0 ? null : (
    <tr style={{ height }}>
      <td colSpan={3} />
    </tr>
  );
}

function OrderTable({ orders, windowed }: { orders: Order[]; windowed: boolean }) {
  const [scrollTop, setScrollTop] = useState(0);
  const { first, last } = windowed
    ? windowRange({
        scrollTop,
        rowHeight: ROW_HEIGHT,
        viewportHeight: VIEWPORT_HEIGHT,
        count: orders.length,
        overscan: 3,
      })
    : { first: 0, last: orders.length };
  return (
    <Profiler id={windowed ? "windowed" : "full"} onRender={log.onRender}>
      <div
        style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
        onScroll={windowed ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
      >
        {/* The header row is row 1, so data row i is row i + 2 of orders.length + 1. */}
        <table aria-rowcount={orders.length + 1}>
          <thead>
            <tr aria-rowindex={1}>
              <th>Order</th>
              <th>Customer</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            <Spacer height={first * ROW_HEIGHT} />
            {orders.slice(first, last).map((order, i) => (
              <tr key={order.id} aria-rowindex={first + i + 2} style={rowStyle}>
                <td>{order.id}</td>
                <td>{order.customer}</td>
                <td>{(order.totalCents / 100).toFixed(2)}</td>
              </tr>
            ))}
            <Spacer height={(orders.length - last) * ROW_HEIGHT} />
          </tbody>
        </table>
      </div>
    </Profiler>
  );
}

const mountCost: Record<string, number> = {};
for (const windowed of [false, true]) {
  const name = windowed ? "windowed" : "full";
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  log.clear();
  await act(() => root.render(<OrderTable orders={orders} windowed={windowed} />));
  mountCost[name] = log.entries[0]?.actualDuration ?? 0;
  const dataRows = () => container.querySelectorAll("tbody tr[aria-rowindex]");
  const rowCount = container.querySelector("table")?.getAttribute("aria-rowcount");
  console.log(`${name}: ${dataRows().length} data rows, aria-rowcount ${rowCount}`);

  const scroller = container.firstElementChild;
  if (!(scroller instanceof HTMLElement)) throw new Error("not rendered");
  scroller.scrollTop = 4000;
  await act(() => scroller.dispatchEvent(new Event("scroll")));
  const rows = dataRows();
  const firstRow = rows[0];
  const lastRow = rows[rows.length - 1];
  console.log(
    `  after scrollTop 4000: ${rows.length} data rows,`,
    `aria-rowindex ${firstRow?.getAttribute("aria-rowindex")}`,
    `(${firstRow?.firstElementChild?.textContent}) ..`,
    `${lastRow?.getAttribute("aria-rowindex")}`,
    `(${lastRow?.firstElementChild?.textContent})`,
  );
  console.log(`  commits: ${log.lines().join(" ")}`);
  await act(() => root.unmount());
  container.remove();
}
// Durations vary between runs; only the comparison is printed (same in every run).
const cheaper = (mountCost.windowed ?? 0) < (mountCost.full ?? 0);
console.log(`windowed mount cheaper: ${cheaper}`);
await cleanup();
