// file: examples/2.10/window-height-mismatch.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { windowRange } from "./window-range.ts";

const ROW_HEIGHT = 32; // what the arithmetic assumes
const VIEWPORT_HEIGHT = 320;

// `cssRowHeight` stands in for the stylesheet: broken when it is not ROW_HEIGHT.
function List({ count, cssRowHeight }: { count: number; cssRowHeight: number }) {
  const [scrollTop, setScrollTop] = useState(0);
  const range = { scrollTop, rowHeight: ROW_HEIGHT, viewportHeight: VIEWPORT_HEIGHT };
  const { first, last } = windowRange({ ...range, count, overscan: 3 });
  const rowStyle = { height: cssRowHeight };
  return (
    <div
      style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div className="spacer" style={{ height: first * ROW_HEIGHT }} />
      {Array.from({ length: last - first }, (_, i) => (
        <div key={first + i} className="item" data-i={first + i} style={rowStyle}>
          Item {first + i}
        </div>
      ))}
      <div className="spacer" style={{ height: (count - last) * ROW_HEIGHT }} />
    </div>
  );
}

// happy-dom keeps inline styles but lays nothing out, so we add up the heights a
// browser would stack: the top spacer, then the rendered rows one after another.
function report(container: HTMLElement, scrollTop: number): string {
  const px = (el: Element | null | undefined) =>
    el instanceof HTMLElement ? Number.parseFloat(el.style.height) : 0;
  const items = [...container.querySelectorAll<HTMLElement>(".item")];
  const rowsStart = px(container.querySelector(".spacer"));
  const rowsEnd = rowsStart + items.reduce((sum, item) => sum + px(item), 0);
  const viewportEnd = scrollTop + VIEWPORT_HEIGHT;
  const blank = Math.max(0, viewportEnd - rowsEnd);
  const ids = `${items[0]?.dataset.i}-${items[items.length - 1]?.dataset.i}`;
  return `rows ${ids} end at ${rowsEnd} px; viewport ends at ${viewportEnd} px; ` +
    `blank ${blank} px`;
}

for (const cssRowHeight of [24, 32]) {
  console.log(`CSS row height ${cssRowHeight}px, ROW_HEIGHT ${ROW_HEIGHT}:`);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<List count={5000} cssRowHeight={cssRowHeight} />));
  const scroller = container.firstElementChild;
  if (!(scroller instanceof HTMLElement)) throw new Error("not rendered");
  for (const top of [4000, 8000]) {
    scroller.scrollTop = top;
    await act(() => scroller.dispatchEvent(new Event("scroll")));
    console.log(`  scrollTop ${top}: ${report(container, top)}`);
  }
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
