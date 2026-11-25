// file: examples/2.10/cheat-sheet.tsx
// Chapter 2.10 in one file. Run it uncompiled and compiled, then compare the counts:
//   node --import tsx examples/2.10/cheat-sheet.tsx
//   node --import ./examples/2.10/react-compiler.mts examples/2.10/cheat-sheet.tsx
import { cleanup } from "./dom.ts"; // happy-dom first: react-dom checks for a DOM once
import { act, memo, Profiler, useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";
import { windowRange } from "./window-range.ts";

// 1. Measure first. One <Profiler> INSIDE each component you count; print counts and
//    phases, never durations (they vary). Production builds never call onRender: use
//    a profiling build (react-dom/profiling). Never count with a module variable
//    mutated during render: the compiler bails out of that component.
const log = createRenderLog();
let filterCalls = 0; // counted in a plain function, outside any component

type Order = { id: string; totalCents: number };
const orders: Order[] = Array.from({ length: 5000 }, (_, i) => ({
  id: `A-${String(i + 1).padStart(4, "0")}`,
  totalCents: 1000 + ((i * 7919) % 90000),
}));
function filterOrders(minCents: number): Order[] {
  filterCalls++;
  return orders.filter((o) => o.totalCents >= minCents);
}

// 5. Windowing: render only the rows in the viewport plus overscan; spacer rows keep
//    the scrollbar honest. ROW_HEIGHT must match the CSS; the container needs a fixed
//    height. Key rows by id, never by window position.
const ROW_HEIGHT = 32;
const VIEWPORT_HEIGHT = 320;

// 2. memo skips a re-render only if every prop is Object.is-equal to the last one:
//    pass primitives, ids and stable functions. Never a custom comparison that
//    ignores a prop (stale handler). Keep existing memo when the compiler is on.
type RowProps = { order: Order; open: boolean; onOpen: (id: string) => void };
const Row = memo(function Row({ order, open, onOpen }: RowProps) {
  return (
    <Profiler id="row" onRender={log.onRender}>
      <tr style={{ height: ROW_HEIGHT }} onClick={() => onOpen(order.id)}>
        <td>{open ? `${order.id} (open)` : order.id}</td>
        <td>{(order.totalCents / 100).toFixed(2)}</td>
      </tr>
    </Profiler>
  );
});

function Hint() {
  return <p>Click a row to open it.</p>;
}

// 4. React Compiler caches values, functions and JSX of rule-following components
//    (pure render, no mutation, Rules of Hooks) and bails out of the rest, silently:
//    check its logger. Here it caches <Hint /> without memo. "use no memo", first in
//    a function, opts that function out: a temporary escape hatch with a ticket.
function ScrollInfo({ scrollTop }: { scrollTop: number }) {
  return (
    <>
      <p>scrolled {scrollTop}px</p>
      <Profiler id="hint" onRender={log.onRender}>
        <Hint />
      </Profiler>
    </>
  );
}
function LegacyScrollInfo({ scrollTop }: { scrollTop: number }) {
  "use no memo"; // TODO(ACME-212): remove after the audit
  return (
    <>
      <p>scrolled {scrollTop}px</p>
      <Profiler id="legacy-hint" onRender={log.onRender}>
        <Hint />
      </Profiler>
    </>
  );
}

function OrderTable({ minCents }: { minCents: number }) {
  const [scrollTop, setScrollTop] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  // 3. useMemo and useCallback only where a measurement asks: a slow calculation, or
  //    a value a memo child or a hook dependency receives. List every value read.
  const visible = useMemo(() => filterOrders(minCents), [minCents]);
  const onOpen = useCallback((id: string) => setOpenId(id), []);
  const { first, last } = windowRange({
    scrollTop,
    rowHeight: ROW_HEIGHT,
    viewportHeight: VIEWPORT_HEIGHT,
    count: visible.length,
    overscan: 3,
  });
  return (
    <>
      <ScrollInfo scrollTop={scrollTop} />
      <LegacyScrollInfo scrollTop={scrollTop} />
      <div
        style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <table>
          <tbody>
            <tr style={{ height: first * ROW_HEIGHT }} />
            {visible.slice(first, last).map((order) => (
              <Row
                key={order.id}
                order={order}
                open={order.id === openId}
                onOpen={onOpen}
              />
            ))}
            <tr style={{ height: (visible.length - last) * ROW_HEIGHT }} />
          </tbody>
        </table>
      </div>
    </>
  );
}

// Run: mount, open a row, scroll 4,000 px, then raise the price filter.
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(step: string): void {
  const tally: Record<string, number> = {};
  for (const line of log.lines()) tally[line] = (tally[line] ?? 0) + 1;
  const counts = Object.entries(tally).map(([key, n]) => `${key}=${n}`);
  const rows = container.querySelectorAll("tr[style*='32px']");
  const firstId = rows[0]?.querySelector("td")?.textContent ?? "-";
  console.log(`${step.padEnd(9)} rows ${rows.length}, first ${firstId}`);
  console.log(`  filters ${filterCalls}, ${counts.join(" ")}`);
  log.clear();
}
await act(() => root.render(<OrderTable minCents={0} />));
report("mount");
await act(() => container.querySelector("tr[style*='32px']")?.dispatchEvent(
  new MouseEvent("click", { bubbles: true }),
));
report("open");
const scroller = container.querySelector("div");
if (scroller === null) throw new Error("not rendered");
scroller.scrollTop = 4000; // happy-dom stores it; the event makes React read it
await act(() => scroller.dispatchEvent(new Event("scroll")));
report("scroll");
await act(() => root.render(<OrderTable minCents={50_000} />));
report("filter");
await act(() => root.unmount());
await cleanup();
