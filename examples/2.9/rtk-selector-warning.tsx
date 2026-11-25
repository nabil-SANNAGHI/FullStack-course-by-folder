// file: examples/2.9/rtk-selector-warning.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Provider, useSelector } from "react-redux";
import { makeStore, noteChanged, type RootState } from "./rtk-cart-slice.ts";

const renders = { badge: 0 }; // demo only
function CartBadge() {
  renders.badge += 1;
  // Broken: a new object on every call, so `===` never sees "the same value".
  const { n } = useSelector((s: RootState) => ({ n: s.cart.lines.length }));
  return <output>Lines: {n}</output>;
}

const store = makeStore();
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Provider store={store}><CartBadge /></Provider>));
await act(() => store.dispatch(noteChanged("leave at the door"))); // unrelated
await act(() => store.dispatch(noteChanged("ring twice"))); // unrelated
console.log(`screen: ${container.textContent}; badge renders ${renders.badge}`);
await act(() => root.unmount());
await cleanup();
