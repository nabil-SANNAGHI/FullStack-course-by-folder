// file: examples/2.3/local-variable.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

// Broken: a local variable is not memory. Each render starts it again at 0, and
// changing it does not ask React to render.
function ClickCounter() {
  let clicks = 0;
  function handleClick() {
    clicks = clicks + 1;
    console.log(`handler ran, clicks = ${clicks}`);
  }
  return <button onClick={handleClick}>Clicked {clicks} times</button>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<ClickCounter />));
const button = container.querySelector("button");
if (button === null) throw new Error("no button rendered");

for (let i = 0; i < 3; i++) {
  await act(() => button.click());
  console.log(`screen: ${button.textContent}`);
}
// Something else re-renders the counter: the function runs again, clicks restarts.
await act(() => root.render(<ClickCounter />));
await act(() => button.click());
await act(() => root.unmount());
await cleanup();
