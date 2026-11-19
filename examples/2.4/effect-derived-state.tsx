// file: examples/2.4/effect-derived-state.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const mugCents = 1200;
let log: string[] = []; // demo only

// Broken: the total is copied into state by an effect.
function EffectTotal() {
  const [qty, setQty] = useState(1);
  const [total, setTotal] = useState(0);
  useEffect(() => setTotal(qty * mugCents), [qty]);
  log.push(`qty ${qty} total ${total}`);
  return <button onClick={() => setQty(qty + 1)}>+</button>;
}

// Fixed: the total is derived during render (Section 2.3.5).
function RenderTotal() {
  const [qty, setQty] = useState(1);
  const total = qty * mugCents;
  log.push(`qty ${qty} total ${total}`);
  return <button onClick={() => setQty(qty + 1)}>+</button>;
}

for (const Cart of [EffectTotal, RenderTotal]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Cart />)); // no <StrictMode>
  await act(() => container.querySelector("button")?.click());
  console.log(`${Cart.name}: ${log.length} renders`);
  for (const line of log) console.log(`  ${line}`);
  log = [];
  await act(() => root.unmount());
}
await cleanup();
