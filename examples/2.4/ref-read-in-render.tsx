// file: examples/2.4/ref-read-in-render.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

// Broken: the ref changes, but nothing tells React to render again.
function RefShown() {
  const clicks = useRef(0);
  return <button onClick={() => (clicks.current += 1)}>Clicks: {clicks.current}</button>;
}

// Fixed: what the screen shows lives in state.
function StateShown() {
  const [clicks, setClicks] = useState(0);
  return <button onClick={() => setClicks(clicks + 1)}>Clicks: {clicks}</button>;
}

for (const Shown of [RefShown, StateShown]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Shown />)); // no <StrictMode>
  for (let i = 0; i < 3; i += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  console.log(`${Shown.name.padEnd(10)} after 3 clicks: ${container.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
