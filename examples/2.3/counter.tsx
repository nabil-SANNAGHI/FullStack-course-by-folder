// file: examples/2.3/counter.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

function ClickCounter() {
  const [clicks, setClicks] = useState(0);
  console.log(`render: clicks = ${clicks}`); // demo only: logging in render is impure
  function handleClick() {
    setClicks(clicks + 1);
  }
  return <button onClick={handleClick}>Clicked {clicks} times</button>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<ClickCounter />)); // no <StrictMode>: one render each
const button = container.querySelector("button");
if (button === null) throw new Error("no button rendered");

for (let i = 0; i < 3; i++) {
  await act(() => button.click());
  console.log(`screen: ${button.textContent}`);
}
await act(() => root.unmount());
await cleanup();
