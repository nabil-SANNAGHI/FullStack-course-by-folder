// file: examples/2.11/solutions/ex-vertical-tabs.tsx
import "../dom.ts";
import { useId, useRef, useState, type KeyboardEvent } from "react";

export const TABS = ["Details", "Payment", "History"] as const;
type Tab = (typeof TABS)[number];

// APG tabs pattern, vertical: Down and Up replace Right and Left.
export function VerticalTabs() {
  const [selected, setSelected] = useState<Tab>("Details");
  const tabs = useRef(new Map<Tab, HTMLButtonElement>());
  const id = useId();

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.indexOf(selected);
    const moves: Record<string, number> = {
      ArrowDown: (index + 1) % TABS.length, // wraps from last to first
      ArrowUp: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = TABS[moves[event.key] ?? -1];
    if (next === undefined) return; // Tab and other keys keep their default
    event.preventDefault(); // in a browser, arrows also scroll the page
    setSelected(next);
    tabs.current.get(next)?.focus();
  }

  return (
    <div style={{ display: "flex" }}>
      {/* aria-orientation tells screen readers to expect Up and Down (APG tabs). */}
      <div role="tablist" aria-label="Order" aria-orientation="vertical"
        onKeyDown={onKeyDown}>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`${id}-${tab}`}
            aria-selected={tab === selected}
            aria-controls={`${id}-panel`}
            tabIndex={tab === selected ? 0 : -1} // roving: one Tab stop
            onClick={() => setSelected(tab)}
            ref={(node) => {
              if (node) tabs.current.set(tab, node);
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${selected}`}
        tabIndex={0}>
        <p>{selected} of order A-1001</p>
      </div>
    </div>
  );
}
