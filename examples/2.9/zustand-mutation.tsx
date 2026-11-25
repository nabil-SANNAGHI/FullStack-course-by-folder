// file: examples/2.9/zustand-mutation.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";

type ListState = { lines: string[]; addBroken: (sku: string) => void };
const useList = create<ListState>()((set) => ({
  lines: [],
  // Broken: pushes into the current array, so the "new" lines is the old one.
  addBroken: (sku) =>
    set((s) => {
      s.lines.push(sku);
      return { lines: s.lines };
    }),
}));
// Fixed: a new array (immutable update, Section 2.3.4).
const addFixed = (sku: string) => useList.setState((s) => ({ lines: [...s.lines, sku] }));

function Lines() {
  return <span>{useList((s) => s.lines).join(", ") || "(empty)"}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Lines />));
let notified = 0;
useList.subscribe(() => {
  notified += 1;
});
await act(() => useList.getState().addBroken("LAMP-01"));
const state = useList.getState().lines.join(", ");
console.log(`broken: state [${state}], screen "${container.textContent}"`);
await act(() => addFixed("MUG-02"));
console.log(`fixed:  screen "${container.textContent}"`);
console.log(`listeners notified: ${notified}`);
await act(() => root.unmount());
await cleanup();
