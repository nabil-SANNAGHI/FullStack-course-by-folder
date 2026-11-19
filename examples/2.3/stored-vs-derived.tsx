// file: examples/2.3/stored-vs-derived.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Line = Readonly<{ sku: string; unitCents: number; qty: number }>;
const start: readonly Line[] = [
  { sku: "mug", unitCents: 1200, qty: 1 },
  { sku: "lamp", unitCents: 4550, qty: 1 },
];

function usd(cents: number): string {
  return `$${Math.trunc(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
function sum(lines: readonly Line[]): number {
  return lines.reduce((total, l) => total + l.unitCents * l.qty, 0);
}
function addOne(lines: readonly Line[], sku: string): readonly Line[] {
  return lines.map((l) => (l.sku === sku ? { ...l, qty: l.qty + 1 } : l));
}
function Summary({ lines, total }: { lines: readonly Line[]; total: number }) {
  return <p>{lines.map((l) => `${l.sku} x${l.qty}`).join(", ")} = {usd(total)}</p>;
}

// Broken: the total is stored next to the lines, so every handler must update both.
function StoredTotalCart() {
  const [lines, setLines] = useState(start);
  const [total, setTotal] = useState(sum(start));
  function handleAddMug() {
    setLines(addOne(lines, "mug"));
    setTotal(total + 1200); // this handler remembers the total
  }
  function handleAddLamp() {
    setLines(addOne(lines, "lamp")); // this one forgets it
  }
  return (
    <>
      <button onClick={handleAddMug}>+ mug</button>
      <button onClick={handleAddLamp}>+ lamp</button>
      <Summary lines={lines} total={total} />
    </>
  );
}

// Fixed: the total is derived from the lines during every render.
function DerivedTotalCart() {
  const [lines, setLines] = useState(start);
  const total = sum(lines); // derived state: computed, never stored
  return (
    <>
      <button onClick={() => setLines(addOne(lines, "mug"))}>+ mug</button>
      <button onClick={() => setLines(addOne(lines, "lamp"))}>+ lamp</button>
      <Summary lines={lines} total={total} />
    </>
  );
}

for (const Cart of [StoredTotalCart, DerivedTotalCart]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Cart />)); // no <StrictMode>
  const [mug, lamp] = container.querySelectorAll("button");
  if (mug === undefined || lamp === undefined) throw new Error("buttons missing");
  const show = (step: string) =>
    console.log(`  ${step.padEnd(7)} ${container.querySelector("p")?.textContent}`);
  console.log(`${Cart.name}:`);
  show("mount");
  await act(() => mug.click());
  show("+ mug");
  await act(() => lamp.click());
  show("+ lamp");
  await act(() => root.unmount());
}
await cleanup();
