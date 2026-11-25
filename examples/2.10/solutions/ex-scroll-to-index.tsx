// file: examples/2.10/solutions/ex-scroll-to-index.tsx
import "../dom.ts";
import { useRef, useState } from "react";
import { windowRange } from "../window-range.ts";

export const ROW_HEIGHT = 32;
export const VIEWPORT_HEIGHT = 320;

// Pure: the scrollTop that makes row i the first visible row, clamped to what a browser
// allows (0 at the top, the list's height minus the viewport at the bottom).
export function scrollTopFor(i: number, count: number): number {
  const max = Math.max(0, count * ROW_HEIGHT - VIEWPORT_HEIGHT);
  return Math.min(Math.max(0, i * ROW_HEIGHT), max);
}

export function WindowedList({ items, jumpTo }: { items: number[]; jumpTo: number }) {
  const [scrollTop, setScrollTop] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const { first, last } = windowRange({
    scrollTop,
    rowHeight: ROW_HEIGHT,
    viewportHeight: VIEWPORT_HEIGHT,
    count: items.length,
    overscan: 3,
  });

  function scrollToIndex(i: number): void {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = scrollTopFor(i, items.length);
    // A browser also fires "scroll" for this; setting the same value again is a no-op.
    // Reading el.scrollTop back keeps whatever the browser itself clamped.
    setScrollTop(el.scrollTop);
  }

  return (
    <>
      <button onClick={() => scrollToIndex(jumpTo)}>Go to {jumpTo}</button>
      <div
        ref={scroller}
        style={{ height: VIEWPORT_HEIGHT, overflowY: "auto" }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div style={{ height: first * ROW_HEIGHT }} />
        {items.slice(first, last).map((item) => (
          <div key={item} className="item" style={{ height: ROW_HEIGHT }}>
            Item {item}
          </div>
        ))}
        <div style={{ height: (items.length - last) * ROW_HEIGHT }} />
      </div>
    </>
  );
}
