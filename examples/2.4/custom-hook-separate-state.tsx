// file: examples/2.4/custom-hook-separate-state.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

function useCartCount() {
  const [count, setCount] = useState(0);
  return { count, add: () => setCount((c) => c + 1) };
}

// Broken: each call of useCartCount gets its own state, so the badge never changes.
function BadgeBroken() {
  const { count } = useCartCount();
  return <p>cart: {count}</p>;
}

function AddButtonBroken() {
  const { count, add } = useCartCount();
  return <button onClick={add}>Add (button sees {count})</button>;
}

function ShopBroken() {
  return <><BadgeBroken /><AddButtonBroken /></>;
}

// Fixed: one call, in the closest common parent; values go down as props.
function ShopLifted() {
  const { count, add } = useCartCount();
  return (
    <>
      <p>cart: {count}</p>
      <button onClick={add}>Add (button sees {count})</button>
    </>
  );
}

for (const Shop of [ShopBroken, ShopLifted]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Shop />)); // no <StrictMode>
  const button = container.querySelector("button");
  await act(() => button?.click());
  await act(() => button?.click());
  const badge = container.querySelector("p")?.textContent;
  console.log(`${Shop.name.padEnd(10)} "${badge}", "${button?.textContent}"`);
  await act(() => root.unmount());
}
await cleanup();
