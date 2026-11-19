// file: examples/2.3/solutions/ex-add-three.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

// Broken: each call queues "replace with n + 1", computed from the same snapshot.
function Broken() {
  const [n, setN] = useState(0);
  function addThree() {
    setN(n + 1);
    setN(n + 1);
    setN(n + 1);
  }
  return <button onClick={addThree}>{n}</button>;
}

// Fixed: each updater receives the result of the one before it in the queue.
function Fixed() {
  const [n, setN] = useState(0);
  function addThree() {
    setN((x) => x + 1);
    setN((x) => x + 1);
    setN((x) => x + 1);
  }
  return <button onClick={addThree}>{n}</button>;
}

for (const Component of [Broken, Fixed]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component />)); // no <StrictMode>
  const button = container.querySelector("button");
  if (button === null) throw new Error("no button rendered");
  for (let i = 0; i < 3; i++) await act(() => button.click());
  console.log(`${Component.name.toLowerCase()} ${button.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
