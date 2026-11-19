// file: examples/2.3/snapshot.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

// Broken: after setQty, `qty` in this handler is still this render's value.
function AddButton() {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  function handleAdd() {
    setQty(qty + 1);
    setMessage(`Quantity is now ${qty}`);
  }
  return <button onClick={handleAdd}>Qty {qty}. {message}</button>;
}

// Fixed: compute the next value once, then use it for both updates.
function FixedAddButton() {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  function handleAdd() {
    const next = qty + 1;
    setQty(next);
    setMessage(`Quantity is now ${next}`);
  }
  return <button onClick={handleAdd}>Qty {qty}. {message}</button>;
}

for (const Button of [AddButton, FixedAddButton]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Button />));
  const button = container.querySelector("button");
  if (button === null) throw new Error("no button rendered");
  await act(() => button.click());
  console.log(`${Button.name.padEnd(14)} screen: ${button.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
