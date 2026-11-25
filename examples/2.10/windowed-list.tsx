// file: examples/2.10/windowed-list.tsx
import { cleanup } from "./dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";
import { windowRange } from "./window-range.ts";

const ROW_HEIGHT = 32;
const VIEWPORT_HEIGHT = 320;
const log = createRenderLog();

function WindowedList({ items }: { items: number[] }) {
  const [scrollTop, setScrollTop] = useState(0);
  const { first, last } = windowRange({
    scrollTop,
    rowHeight: ROW_HEIGHT,
    viewportHeight: VIEWPORT_HEIGHT,
    count: items.length,
    overscan: 3,
  });
  return (
    <Profiler id="list" onRender={log.onRender}>
      <div
        style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        {/* Spacers stand in for the rows above and below the window. */}
        <div style={{ height: first * ROW_HEIGHT }} />
        {items.slice(first, last).map((item) => (
          <div key={item} className="item" style={{ height: ROW_HEIGHT }}>
            Item {item}
          </div>
        ))}
        <div style={{ height: (items.length - last) * ROW_HEIGHT }} />
      </div>
    </Profiler>
  );
}

const items = Array.from({ length: 10_000 }, (_, i) => i);
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<WindowedList items={items} />));

function report(label: string): void {
  const rendered = container.querySelectorAll(".item");
  const firstText = rendered[0]?.textContent;
  const lastText = rendered[rendered.length - 1]?.textContent;
  console.log(`${label}: ${rendered.length} items, ${firstText} .. ${lastText}`);
}
report("mount");

// happy-dom stores scrollTop but does no layout, so we set it and fire the event.
const scroller = container.firstElementChild;
if (!(scroller instanceof HTMLElement)) throw new Error("not rendered");
for (const top of [4000, 4010, 319_680]) {
  scroller.scrollTop = top;
  await act(() => scroller.dispatchEvent(new Event("scroll")));
  report(`scrollTop ${top}`);
}
console.log(log.lines().join(" "));
await act(() => root.unmount());
await cleanup();
