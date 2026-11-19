// file: examples/2.3/solutions/ex-derived-state.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Line = Readonly<{ id: string; name: string; qty: number }>;
const start: readonly Line[] = [
  { id: "p-mug", name: "Mug", qty: 1 },
  { id: "p-lamp", name: "Lamp", qty: 2 },
];
const bumpAll = (lines: readonly Line[]) => lines.map((l) => ({ ...l, qty: l.qty + 1 }));

type ViewProps = {
  onSelect: () => void;
  onBump: () => void;
  selected: Line | undefined;
  count: number;
};
function View({ onSelect, onBump, selected, count }: ViewProps) {
  return (
    <>
      <button onClick={onSelect}>select Mug</button>
      <button onClick={onBump}>bump</button>
      <p>{selected?.qty ?? "-"} / {count}</p>
    </>
  );
}

// Broken: a copy of the selected line and a stored count, both written once.
function Broken() {
  const [lines, setLines] = useState(start);
  const [selected, setSelected] = useState<Line | undefined>(undefined);
  const [count] = useState(3); // the sum at mount, never updated again
  return (
    <View
      onSelect={() => setSelected(lines.find((l) => l.id === "p-mug"))}
      onBump={() => setLines(bumpAll(lines))}
      selected={selected}
      count={count}
    />
  );
}

// Fixed: store the minimum (the lines and an id) and derive the rest each render.
function Fixed() {
  const [lines, setLines] = useState(start);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = lines.find((l) => l.id === selectedId);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  return (
    <View
      onSelect={() => setSelectedId("p-mug")}
      onBump={() => setLines(bumpAll(lines))}
      selected={selected}
      count={count}
    />
  );
}

for (const Component of [Broken, Fixed]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component />)); // no <StrictMode>
  const [select, bump] = container.querySelectorAll("button");
  if (select === undefined || bump === undefined) throw new Error("buttons missing");
  await act(() => select.click());
  await act(() => bump.click());
  const text = container.querySelector("p")?.textContent;
  console.log(`${Component.name.toLowerCase()} ${text}`);
  await act(() => root.unmount());
}
await cleanup();
