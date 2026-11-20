// file: examples/2.4/ref-vs-state.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

let renders = 0; // demo only
let reported = -1; // demo only: what the Report button saw

// Counting clicks for analytics: the number is never shown on screen.
function StateCounter({ label }: { label: string }) {
  renders += 1;
  const [clicks, setClicks] = useState(0); // every click re-renders
  return (
    <>
      <button onClick={() => setClicks(clicks + 1)}>{label}</button>
      <button onClick={() => (reported = clicks)}>Report</button>
    </>
  );
}

function LetCounter({ label }: { label: string }) {
  renders += 1;
  let clicks = 0; // a fresh variable on every render
  return (
    <>
      <button onClick={() => (clicks += 1)}>{label}</button>
      <button onClick={() => (reported = clicks)}>Report</button>
    </>
  );
}

function RefCounter({ label }: { label: string }) {
  renders += 1;
  const clicks = useRef(0); // the same object on every render
  return (
    <>
      <button onClick={() => (clicks.current += 1)}>{label}</button>
      <button onClick={() => (reported = clicks.current)}>Report</button>
    </>
  );
}

for (const Counter of [StateCounter, LetCounter, RefCounter]) {
  renders = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Counter label="Like" />)); // no <StrictMode>
  const [like, report] = container.querySelectorAll("button");
  for (let i = 0; i < 3; i += 1) await act(() => like?.click());
  await act(() => root.render(<Counter label="Like!" />)); // the parent re-renders
  await act(() => report?.click());
  console.log(`${Counter.name.padEnd(12)} renders ${renders}, reported ${reported}`);
  await act(() => root.unmount());
}
await cleanup();
