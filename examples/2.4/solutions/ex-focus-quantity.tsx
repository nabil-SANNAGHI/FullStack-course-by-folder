// file: examples/2.4/solutions/ex-focus-quantity.tsx
import { cleanup } from "../dom.ts";
import { act, useRef, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";

// Ref as a prop (React 19): take `ref` like any other prop and put it on the input.
function QuantityInput({ ref, ...props }: ComponentProps<"input">) {
  return <input ref={ref} type="number" min={1} max={99} {...props} />;
}

function CartLine() {
  const inputRef = useRef<HTMLInputElement>(null);
  // The ref is read in the click handler, after the commit, never during render.
  return (
    <>
      <span>Mug</span>
      <QuantityInput ref={inputRef} defaultValue={1} aria-label="Quantity" />
      <button onClick={() => inputRef.current?.focus()}>Change quantity</button>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container); // focus needs a node attached to the document
await act(() => root.render(<CartLine />)); // no <StrictMode>
const input = container.querySelector("input");
console.log(`before click: focused ${document.activeElement === input}`);
await act(() => container.querySelector("button")?.click());
console.log(`after click: focused ${document.activeElement === input}`);
await act(() => root.unmount());
await cleanup();
