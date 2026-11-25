// file: examples/2.10/solutions/ex-sort-memo.tsx
import { cleanup, type } from "../dom.ts";
import { act, memo, Profiler, useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "../render-log.ts";

type Order = { id: string; totalCents: number };
const orders: Order[] = Array.from({ length: 200 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  totalCents: (i * 7919) % 100_000, // a fixed, scrambled order of totals
}));

const log = createRenderLog();
let sorts = 0; // demo only: run uncompiled (a module counter stops compilation)

const Row = memo(function Row(props: { order: Order; onOpen: (id: string) => void }) {
  const { order, onOpen } = props;
  return (
    <Profiler id="row" onRender={log.onRender}>
      <li onClick={() => onOpen(order.id)}>{order.id}</li>
    </Profiler>
  );
});

function OrderList() {
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const sorted = useMemo(() => {
    sorts++;
    return [...orders].sort((a, b) => b.totalCents - a.totalCents); // copy, then sort
  }, []); // `orders` is a module constant: nothing to depend on
  const onOpen = useCallback((id: string) => setOpen(id), []); // setters are stable
  return (
    <>
      <input value={note} onChange={(e) => setNote(e.target.value)} />
      <p>open: {open ?? "none"}</p>
      <ul>
        {sorted.map((o) => <Row key={o.id} order={o} onOpen={onOpen} />)}
      </ul>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderList />)); // no <StrictMode>
const mountSorts = sorts;
console.log(`mount: sorts ${sorts}, row renders ${log.counts().row}`);
log.clear();
const input = container.querySelector("input");
if (!input) throw new Error("not rendered");
for (const text of ["g", "gi", "gif"]) await act(() => type(input, text));
console.log(`typing: sorts ${sorts - mountSorts}, row renders`, log.counts());
console.log("first row:", container.querySelector("li")?.textContent);
await act(() => root.unmount());
await cleanup();
