// file: examples/2.9/cart-badge-store.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore, useStoreSelector } from "./external-store.ts";

type Line = { sku: string; priceCents: number; quantity: number };
type CartState = { lines: Line[]; note: string };
type CartAction =
  | { type: "added"; sku: string; priceCents: number }
  | { type: "noteChanged"; note: string };

// The update rules: a pure reducer (Section 2.3.4) that returns new objects.
function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "added": {
      const line = { sku: action.sku, priceCents: action.priceCents, quantity: 1 };
      return { ...state, lines: [...state.lines, line] };
    }
    case "noteChanged":
      return { ...state, note: action.note };
  }
}

const cartStore = createExternalStore<CartState>({ lines: [], note: "" });
const dispatch = (action: CartAction) =>
  cartStore.setState(cartReducer(cartStore.getState(), action));

// Selectors: pure functions from the whole state to the slice one component needs.
const selectCount = (s: CartState) => s.lines.reduce((n, l) => n + l.quantity, 0);
const selectTotal = (s: CartState) =>
  s.lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
const selectNote = (s: CartState) => s.note;

const renders = { badge: 0, total: 0, note: 0 }; // demo only
function CartBadge() {
  renders.badge += 1;
  return <span id="badge">{useStoreSelector(cartStore, selectCount)} items</span>;
}
function CartTotal() {
  renders.total += 1;
  return <span id="total">{useStoreSelector(cartStore, selectTotal)} cents</span>;
}
function NoteField() {
  renders.note += 1;
  return <span id="note">note: {useStoreSelector(cartStore, selectNote)}</span>;
}
// Header and summary are far apart in the tree; no props, no provider.
function App() {
  return (
    <>
      <header><CartBadge /></header>
      <main><NoteField /><footer><CartTotal /></footer></main>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(label: string) {
  const text = [...container.querySelectorAll("span")].map((s) => s.textContent);
  console.log(`${label.padEnd(12)} ${text.join(" | ")}  ${JSON.stringify(renders)}`);
}
await act(() => root.render(<App />));
report("mount");
await act(() => dispatch({ type: "noteChanged", note: "gift" }));
report("note");
await act(() => dispatch({ type: "added", sku: "LAMP-01", priceCents: 4999 }));
report("added lamp");
await act(() => root.unmount());
await cleanup();
