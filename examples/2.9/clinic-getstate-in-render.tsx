// file: examples/2.9/clinic-getstate-in-render.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { selectCount, useCartStore } from "./zustand-cart-store.ts";

// Broken: reads the store once per render, but nothing subscribes to it.
function BrokenBadge() {
  return <span>{selectCount(useCartStore.getState())} items</span>;
}
// Fixed: the hook subscribes, so a new count re-renders the badge.
function FixedBadge() {
  return <span>{useCartStore(selectCount)} items</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<><BrokenBadge /> | <FixedBadge /></>));
const { dispatch } = useCartStore.getState(); // fine: outside React's render
await act(() => dispatch({ type: "added", sku: "LAMP-01", priceCents: 4999 }));
await act(() => dispatch({ type: "added", sku: "LAMP-01", priceCents: 4999 }));
console.log(`store: ${selectCount(useCartStore.getState())} items`);
console.log(`screen (broken | fixed): ${container.textContent}`);
await act(() => root.unmount());
await cleanup();
