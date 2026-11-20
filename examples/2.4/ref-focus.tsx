// file: examples/2.4/ref-focus.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, type ComponentProps, type RefObject } from "react";
import { createRoot } from "react-dom/client";

// Ref as a prop: React 19 passes `ref` to function components like any other prop.
function QuantityInput({ ref, ...props }: ComponentProps<"input">) {
  return <input ref={ref} type="number" min={1} max={99} {...props} />;
}

function CartLineEditor() {
  const inputRef = useRef<HTMLInputElement>(null);
  // What if we read the ref during render? Demo only: the rule says do not.
  console.log(`render: inputRef.current is ${String(inputRef.current?.tagName ?? null)}`);
  return (
    <>
      <QuantityInput ref={inputRef} defaultValue={2} aria-label="Quantity" />
      <button onClick={() => inputRef.current?.focus()}>Change quantity</button>
    </>
  );
}

// A ref object made outside React, so the script can watch React set and clear it.
const watched: RefObject<HTMLInputElement | null> = { current: null };

const container = document.createElement("div");
document.body.append(container); // focus works only on nodes attached to the document
const root = createRoot(container);
await act(() => root.render(<CartLineEditor />)); // no <StrictMode>
const input = container.querySelector("input");
console.log(`before click: focused ${document.activeElement === input}`);
await act(() => container.querySelector("button")?.click());
console.log(`after click: focused ${document.activeElement === input}`);
await act(() => root.render(<QuantityInput ref={watched} />));
console.log(`while mounted: ${String(watched.current?.tagName)}`);
await act(() => root.render(<p>removed</p>));
console.log(`after removal: ${String(watched.current)}`);
await act(() => root.unmount());
await cleanup();
