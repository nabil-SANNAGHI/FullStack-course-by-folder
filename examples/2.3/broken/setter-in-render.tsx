// file: examples/2.3/broken/setter-in-render.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

// Broken: setQty(qty + 1) runs while rendering; onClick receives its result.
function QuantityBroken() {
  const [qty, setQty] = useState(1);
  return <button onClick={setQty(qty + 1)}>Qty {qty}</button>;
}

// Fixed: onClick receives a function; React calls it on each click.
function Quantity() {
  const [qty, setQty] = useState(1);
  return <button onClick={() => setQty(qty + 1)}>Qty {qty}</button>;
}

for (const Component of [QuantityBroken, Quantity]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(() => root.render(<Component />)); // no <StrictMode>
    await act(() => container.querySelector("button")?.click());
    console.log(`${Component.name}: ${container.textContent}`);
  } catch (error) {
    console.log(`${Component.name} threw: ${(error as Error).message}`);
  }
  await act(() => root.unmount());
}
await cleanup();
