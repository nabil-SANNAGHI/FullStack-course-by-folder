// file: examples/2.10/clinic-window-index-keys.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { windowRange } from "./window-range.ts";

const ROW_HEIGHT = 32;
const ids = Array.from({ length: 500 }, (_, i) => `A-${String(i + 1).padStart(4, "0")}`);
type Variant = "index keys" | "id keys" | "lifted state";
type RowProps = { id: string; open?: boolean; toggle?: (id: string) => void };

// A row with a detail panel. Without `open`/`toggle` it keeps the flag in local state.
function Row({ id, open, toggle }: RowProps) {
  const [local, setLocal] = useState(false);
  const expanded = open ?? local;
  const onClick = () => (toggle ? toggle(id) : setLocal(!local));
  return (
    <div className="row" style={{ height: ROW_HEIGHT }} onClick={onClick}>
      {id}
      {expanded ? " [details]" : ""}
    </div>
  );
}

function OrderList({ variant }: { variant: Variant }) {
  const [scrollTop, setScrollTop] = useState(0);
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setOpenIds((s) => new Set(s.has(id) ? [...s].filter((x) => x !== id) : [...s, id]));
  const { first, last } = windowRange({
    scrollTop, rowHeight: ROW_HEIGHT, viewportHeight: 320, count: ids.length, overscan: 3,
  });
  const rows = ids.slice(first, last).map((id, i) => {
    if (variant === "index keys") return <Row key={i} id={id} />; // a window position
    if (variant === "id keys") return <Row key={id} id={id} />;
    return <Row key={id} id={id} open={openIds.has(id)} toggle={toggle} />;
  });
  return (
    <div
      style={{ height: 320, overflowY: "auto" }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: first * ROW_HEIGHT }} />
      {rows}
      <div style={{ height: (ids.length - last) * ROW_HEIGHT }} />
    </div>
  );
}

for (const variant of ["index keys", "id keys", "lifted state"] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<OrderList variant={variant} />));
  const scroller = container.firstElementChild as HTMLElement;
  const scrollTo = async (top: number) => {
    scroller.scrollTop = top; // happy-dom does no layout: set it, then fire the event
    await act(() => scroller.dispatchEvent(new Event("scroll")));
  };
  const rows = () => [...container.querySelectorAll<HTMLElement>(".row")];
  const expanded = () =>
    rows().filter((r) => r.textContent.endsWith("[details]"))
      .map((r) => r.textContent.slice(0, 6)).join(",") || "none";
  await act(() => rows().find((r) => r.textContent === "A-0005")?.click());
  const steps = [`clicked A-0005, expanded ${expanded()}`];
  await scrollTo(160); // 5 rows down
  steps.push(`5 rows down ${expanded()}`);
  await scrollTo(8000);
  await scrollTo(160); // far away and back
  steps.push(`far and back ${expanded()}`);
  console.log(`${variant.padEnd(12)}: ${steps.join(" | ")}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
