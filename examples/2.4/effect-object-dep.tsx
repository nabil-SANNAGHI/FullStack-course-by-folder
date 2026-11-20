// file: examples/2.4/effect-object-dep.tsx
import { cleanup, type } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const counts = { renders: 0, runs: 0 }; // demo only: renders and effect runs

// Broken: `options` is a new object on every render, so Object.is never matches.
function ObjectDep({ orderId }: { orderId: string }) {
  const [note, setNote] = useState("");
  counts.renders += 1;
  const options = { orderId, includeLines: true };
  useEffect(() => {
    counts.runs += 1; // a real panel would fetch the order with `options` here
  }, [options]);
  return <input value={note} onChange={(e) => setNote(e.target.value)} />;
}

// Fixed: depend on the primitive and create the object inside the effect.
function PrimitiveDep({ orderId }: { orderId: string }) {
  const [note, setNote] = useState("");
  counts.renders += 1;
  useEffect(() => {
    const options = { orderId, includeLines: true };
    counts.runs += options.includeLines ? 1 : 0;
  }, [orderId]);
  return <input value={note} onChange={(e) => setNote(e.target.value)} />;
}

for (const Panel of [ObjectDep, PrimitiveDep]) {
  counts.renders = 0;
  counts.runs = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Panel orderId="A-1" />)); // no <StrictMode>
  const input = container.querySelector("input");
  if (input === null) throw new Error("input not rendered");
  for (const text of ["F", "Fr", "Fra"]) {
    await act(() => type(input, text)); // typing a note re-renders the panel
  }
  const { renders, runs } = counts;
  console.log(`${Panel.name.padEnd(12)} renders ${renders}, effect runs ${runs}`);
  await act(() => root.unmount());
}
await cleanup();
