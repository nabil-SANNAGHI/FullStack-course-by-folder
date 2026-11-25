// file: examples/2.10/clinic-wrong-target.tsx
// Run uncompiled: this is the app before anyone turned the compiler on.
import { cleanup } from "./dom.ts";
import { act, memo, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; totalCents: number };
const orders: Order[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  totalCents: 1000 + ((i * 7919) % 90000),
}));
const log = createRenderLog();
let created = 0; // counts formatter constructions (outside any component)

function newFormatter(currency: string): Intl.NumberFormat {
  created++;
  return new Intl.NumberFormat("en-US", { style: "currency", currency });
}
// Fixed: one formatter per currency, created on first use and then reused.
const cache = new Map<string, Intl.NumberFormat>();
function sharedFormatter(currency: string): Intl.NumberFormat {
  let format = cache.get(currency);
  if (format === undefined) cache.set(currency, (format = newFormatter(currency)));
  return format;
}

// The "optimization" someone added: memo on a header that was never slow.
const Header = memo(function Header() {
  return (
    <Profiler id="header" onRender={log.onRender}>
      <thead><tr><th>Order</th><th>Total</th></tr></thead>
    </Profiler>
  );
});

function Row({ order, shared }: { order: Order; shared: boolean }) {
  // Broken: a new formatter per row per render.
  const format = shared ? sharedFormatter("USD") : newFormatter("USD");
  return (
    <Profiler id="row" onRender={log.onRender}>
      <tr><td>{order.id}</td><td>{format.format(order.totalCents / 100)}</td></tr>
    </Profiler>
  );
}

function OrderTable({ shared }: { shared: boolean }) {
  const [descending, setDescending] = useState(false);
  const sorted = descending ? orders.toReversed() : orders;
  return (
    <>
      <button onClick={() => setDescending(!descending)}>sort</button>
      <table>
        <Header />
        <tbody>
          {sorted.map((o) => <Row key={o.id} order={o} shared={shared} />)}
        </tbody>
      </table>
    </>
  );
}

for (const shared of [false, true]) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  created = 0;
  await act(() => root.render(<OrderTable shared={shared} />));
  const atMount = created;
  created = 0;
  log.clear();
  await act(() => container.querySelector("button")?.click());
  const { header = 0, row = 0 } = log.counts();
  const label = shared ? "shared formatter" : "formatter per row";
  console.log(`${label.padEnd(17)}: formatters: mount ${atMount}, ` +
    `sort ${created} | renders: header ${header}, rows ${row}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
