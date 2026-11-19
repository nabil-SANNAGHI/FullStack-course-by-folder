// file: examples/2.3/stale-timeout.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Broken: the timer callback closes over the qty of the render that created it.
function DelayedAdd() {
  const [qty, setQty] = useState(0);
  function handleClick() {
    setTimeout(() => setQty(qty + 1), 10);
  }
  return <button onClick={handleClick}>{qty}</button>;
}

// Fixed: the updater reads the latest queued value when React applies it.
function FixedDelayedAdd() {
  const [qty, setQty] = useState(0);
  function handleClick() {
    setTimeout(() => setQty((q) => q + 1), 10);
  }
  return <button onClick={handleClick}>{qty}</button>;
}

for (const Button of [DelayedAdd, FixedDelayedAdd]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Button />));
  const button = container.querySelector("button");
  if (button === null) throw new Error("no button rendered");
  await act(async () => {
    button.click();
    button.click(); // a fast double click: both timers start before either fires
    await sleep(30);
  });
  console.log(`${Button.name.padEnd(15)} two clicks -> ${button.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
