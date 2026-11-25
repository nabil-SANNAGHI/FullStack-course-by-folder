// file: examples/2.9/zustand-object-selector.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

type CartState = { count: number; note: string };
const useCart = create<CartState>()(() => ({ count: 2, note: "gift" }));

// Broken in v5 (worked in v4 with an equality function): a new object on every call.
function BrokenSummary() {
  const { count, note } = useCart((s) => ({ count: s.count, note: s.note }));
  return <span>{count} items {note}</span>;
}
// Fix 1: useShallow keeps the previous object while every value is Object.is-equal.
function ShallowSummary() {
  const { count, note } = useCart(useShallow((s) => ({ count: s.count, note: s.note })));
  return <span>{count} items {note}</span>;
}
// Fix 2: one selector per primitive.
function SplitSummary() {
  const count = useCart((s) => s.count);
  const note = useCart((s) => s.note);
  return <span>{count} items {note}</span>;
}

const variants = [
  ["broken", BrokenSummary],
  ["useShallow", ShallowSummary],
  ["split", SplitSummary],
] as const;
for (const [title, Summary] of variants) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  try {
    await act(() => root.render(<Summary />));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`${title}: thrown: ${message.split(". ")[0]}`); // first sentence
  }
  console.log(`${title}: screen "${container.textContent}"`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
