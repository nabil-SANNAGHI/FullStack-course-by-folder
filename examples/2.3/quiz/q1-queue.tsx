// file: examples/2.3/quiz/q1-queue.tsx
import { cleanup } from "../dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

function Stepper() {
  const [n, setN] = useState(1);
  function handleClick() {
    setN((x) => x + 1);
    setN(n + 5);
    setN((x) => x * 2);
    console.log(`handler: n = ${n}`);
  }
  return <button onClick={handleClick}>{n}</button>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Stepper />)); // no <StrictMode>
const button = container.querySelector("button");
if (button === null) throw new Error("no button rendered");

await act(() => button.click());
console.log(`screen: ${button.textContent}`);
await act(() => root.unmount());
await cleanup();
