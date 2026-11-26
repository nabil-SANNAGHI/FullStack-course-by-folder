// file: examples/2.11/order-tabs.tsx
import { cleanup } from "./dom.ts";
import { act, useId, useRef, useState, type KeyboardEvent } from "react";
import { createRoot } from "react-dom/client";
import { getByRole, nameOf, queryAllByRole } from "./a11y.ts";

const TABS = ["All", "Open", "Shipped"] as const;
type Tab = (typeof TABS)[number];
const ORDERS = [
  { id: "A-1001", status: "Open" },
  { id: "A-1002", status: "Shipped" },
  { id: "A-1003", status: "Open" },
];

// APG tabs pattern, automatic activation: the panel is already in memory.
function OrderTabs() {
  const [selected, setSelected] = useState<Tab>("All");
  const tabs = useRef(new Map<Tab, HTMLButtonElement>());
  const id = useId();

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.indexOf(selected);
    const moves: Record<string, number> = {
      ArrowRight: (index + 1) % TABS.length, // wraps from last to first
      ArrowLeft: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = TABS[moves[event.key] ?? -1];
    if (next === undefined) return; // other keys (Tab!) keep their default behavior
    event.preventDefault();
    setSelected(next);
    tabs.current.get(next)?.focus(); // the tabs already exist: no flushSync needed
  }

  const shown = ORDERS.filter((o) => selected === "All" || o.status === selected);
  return (
    <>
      <div role="tablist" aria-label="Order status" onKeyDown={onKeyDown}>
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
        <ul>{shown.map((o) => <li key={o.id}>{o.id}</li>)}</ul>
      </div>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<OrderTabs />));

function report(label: string) {
  const tabs = queryAllByRole(container, "tab");
  const selected = tabs.find((t) => t.getAttribute("aria-selected") === "true");
  const stops = tabs.map((t) => `${nameOf(t)}:${(t as HTMLElement).tabIndex}`);
  const panel = getByRole(container, "tabpanel");
  const rows = panel.querySelectorAll("li").length;
  console.log(`${label.padEnd(10)} focus=${nameOf(document.activeElement!)} ` +
    `selected=${selected && nameOf(selected)} stops=${stops.join(",")} ` +
    `panel=${nameOf(panel)}(${rows})`);
}

const allTab = getByRole(container, "tab", { name: "All" }) as HTMLElement;
allTab.focus(); // where Tab would land: the only tab with tabIndex 0
report("start");
const keys = ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"];
for (const key of keys) {
  const target = document.activeElement!;
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
  report(key);
}
await act(() => root.unmount());
await cleanup();
