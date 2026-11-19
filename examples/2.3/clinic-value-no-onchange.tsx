// file: examples/2.3/clinic-value-no-onchange.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

// Broken: `value` without `onChange`; React keeps the field at "1".
function QtyBroken() {
  const [qty] = useState("1");
  return <input value={qty} />;
}

// Fixed: `onChange` stores each edit, so the next render shows it.
function Qty() {
  const [qty, setQty] = useState("1");
  return <input value={qty} onChange={(e) => setQty(e.target.value)} />;
}

for (const Field of [QtyBroken, Qty]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Field />)); // no <StrictMode>
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  await act(() => type(input, "3"));
  console.log(`${Field.name}: typed "3", field shows "${input.value}"`);
  await act(() => root.unmount());
}
await cleanup();
