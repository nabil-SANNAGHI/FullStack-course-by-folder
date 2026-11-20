// file: examples/2.4/quiz/q7-ref-screen.tsx
import { cleanup } from "../dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Scanner() {
  const scans = useRef(0);
  const [, setTick] = useState(0);
  return (
    <>
      <button onClick={() => (scans.current += 1)}>scan</button>
      <button onClick={() => setTick((t) => t + 1)}>refresh</button>
      <p>Scans: {scans.current}</p>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Scanner />)); // no <StrictMode>
const [scan, refresh] = container.querySelectorAll("button");
if (scan === undefined || refresh === undefined) throw new Error("buttons missing");

for (let i = 0; i < 3; i += 1) await act(() => scan.click());
console.log(`after 3 scans:  ${container.querySelector("p")?.textContent}`);
await act(() => refresh.click());
console.log(`after refresh: ${container.querySelector("p")?.textContent}`);
await act(() => root.unmount());
await cleanup();
