// file: examples/2.9/zustand-cart.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { selectCount, useCartStore } from "./zustand-cart-store.ts";

const renders = { badge: 0, list: 0, note: 0 }; // demo only
function CartBadge() {
  renders.badge += 1;
  return <span>{useCartStore(selectCount)} items</span>;
}
function CartList() {
  renders.list += 1;
  const lines = useCartStore((s) => s.lines);
  return <span>{lines.map((l) => `${l.sku} x${l.quantity}`).join(", ")}</span>;
}
function NoteField() {
  renders.note += 1;
  return <span>note: {useCartStore((s) => s.note)}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(label: string) {
  const text = [...container.querySelectorAll("span")].map((s) => s.textContent);
  console.log(`${label.padEnd(10)} ${text.join(" | ")}  ${JSON.stringify(renders)}`);
}
await act(() =>
  root.render(
    <>
      <header><CartBadge /></header>
      <main><CartList /><NoteField /></main>
    </>,
  ),
);
report("mount");
const { dispatch } = useCartStore.getState(); // actions live in the store
await act(() => dispatch({ type: "added", sku: "LAMP-01", priceCents: 4999 }));
report("add lamp");
await act(() => dispatch({ type: "quantitySet", sku: "LAMP-01", quantity: 3 }));
report("qty 3");
await act(() => dispatch({ type: "quantitySet", sku: "LAMP-01", quantity: 500 }));
report("qty 500");
await act(() => dispatch({ type: "noteChanged", note: "gift" }));
report("note");
await act(() => root.unmount());
await cleanup();
