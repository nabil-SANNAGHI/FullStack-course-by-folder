// file: examples/2.10/memoized-order-history.tsx
import { cleanup, type } from "./dom.ts";
import { act, memo, Profiler, useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type Order = { id: string; customer: string; totalCents: number };
type Sort = "id" | "total";
type HistoryProps = { orders: Order[] };

const customers = ["Mara Lind", "Omar Haddad", "Mei Chen", "Marco Rossi", "Ana Silva"];
const orders: Order[] = Array.from({ length: 2000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  customer: customers[i % customers.length] ?? "unknown",
  totalCents: 1000 + ((i * 7919) % 90000),
}));

const log = createRenderLog();
let calculations = 0; // demo only, as in usememo-basics.tsx

function visibleOrders(all: Order[], text: string, sort: Sort): Order[] {
  calculations++;
  const q = text.toLowerCase();
  const found = all.filter((o) => o.customer.toLowerCase().includes(q));
  return sort === "id" ? found : found.toSorted((a, b) => b.totalCents - a.totalCents);
}

type RowProps = { order: Order; onOpen: (id: string) => void };
const OrderRow = memo(function OrderRow({ order, onOpen }: RowProps) {
  return (
    <Profiler id="row" onRender={log.onRender}>
      <tr onClick={() => onOpen(order.id)}>
        <td>{order.id}</td>
        <td>{order.customer}</td>
      </tr>
    </Profiler>
  );
});

function useHistoryState() {
  const [text, setText] = useState("");
  const [sort, setSort] = useState<Sort>("id");
  const [recent, setRecent] = useState<string[]>([]);
  return { text, setText, sort, setSort, recent, setRecent };
}

function Plain({ orders }: HistoryProps) {
  const s = useHistoryState();
  const visible = visibleOrders(orders, s.text, s.sort);
  const onOpen = (id: string) => s.setRecent((r) => [id, ...r].slice(0, 3));
  return <View {...s} visible={visible} onOpen={onOpen} />;
}

function Memoized({ orders }: HistoryProps) {
  const s = useHistoryState();
  const { text, sort, setRecent } = s;
  const visible = useMemo(() => visibleOrders(orders, text, sort), [orders, text, sort]);
  // The updater reads the latest list, so `recent` is not a dependency.
  const onOpen = useCallback(
    (id: string) => setRecent((r) => [id, ...r].slice(0, 3)),
    [setRecent],
  );
  return <View {...s} visible={visible} onOpen={onOpen} />;
}

type ViewProps = ReturnType<typeof useHistoryState> & {
  visible: Order[];
  onOpen: (id: string) => void;
};
function View({ text, setText, setSort, recent, visible, onOpen }: ViewProps) {
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={() => setSort((v) => (v === "id" ? "total" : "id"))}>sort</button>
      <p>recent: {recent.join(" ") || "none"}</p>
      <table>
        <tbody>
          {visible.map((o) => <OrderRow key={o.id} order={o} onOpen={onOpen} />)}
        </tbody>
      </table>
    </>
  );
}

for (const [name, History] of [["Plain", Plain], ["Memoized", Memoized]] as const) {
  console.log(name);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<History orders={orders} />));
  const input = container.querySelector("input");
  const button = container.querySelector("button");
  if (input === null || button === null) throw new Error("not rendered");
  const step = async (label: string, action: () => void): Promise<void> => {
    calculations = 0;
    log.clear();
    await act(action);
    const rows = container.querySelectorAll("tr").length;
    const line = `rows ${rows}, calculations ${calculations}, row renders`;
    console.log(`  ${label.padEnd(9)} ${line} ${log.entries.length}`);
  };
  await step("type ma", () => type(input, "ma"));
  await step("sort", () => button.click());
  await step("open row", () => container.querySelector("tr")?.click());
  await act(() => root.unmount());
}
await cleanup();
