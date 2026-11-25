// file: examples/2.10/window-what-ifs.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { windowRange } from "./window-range.ts";

const ROW_HEIGHT = 32;
const VIEWPORT_HEIGHT = 320;

function List({ count, overscan }: { count: number; overscan: number }) {
  const [scrollTop, setScrollTop] = useState(0);
  const range = { scrollTop, rowHeight: ROW_HEIGHT, viewportHeight: VIEWPORT_HEIGHT };
  const { first, last } = windowRange({ ...range, count, overscan });
  const above = first * ROW_HEIGHT;
  const below = (count - last) * ROW_HEIGHT;
  return (
    <div
      style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      {above > 0 && <div className="spacer" style={{ height: above }} />}
      {Array.from({ length: last - first }, (_, i) => (
        // The item's position in the whole list is its identity here, so a stable key.
        <div key={first + i} className="item" style={{ height: ROW_HEIGHT }}>
          Item {first + i}
        </div>
      ))}
      {below > 0 && <div className="spacer" style={{ height: below }} />}
    </div>
  );
}

const cases = [
  { label: "(a) overscan 0 ", count: 10_000, overscan: 0 },
  { label: "(a) overscan 10", count: 10_000, overscan: 10 },
  { label: "(b) 4 items    ", count: 4, overscan: 3 },
];
for (const { label, count, overscan } of cases) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<List count={count} overscan={overscan} />));
  const scroller = container.firstElementChild;
  if (!(scroller instanceof HTMLElement)) throw new Error("not rendered");
  scroller.scrollTop = count > 10 ? 4000 : 0;
  await act(() => scroller.dispatchEvent(new Event("scroll")));
  const items = container.querySelectorAll(".item").length;
  const spacers = container.querySelectorAll(".spacer").length;
  console.log(`${label}: ${items} items, ${spacers} spacers`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
