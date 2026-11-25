// file: examples/2.10/compiler-bailouts.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

// (a) The render counter of earlier chapters: a module variable changed during render.
const renders = { parent: 0, child: 0 };

function SaveButton({ label }: { label: string }) {
  renders.child++;
  return <i>{label}</i>;
}

function Parent() {
  renders.parent++;
  const [clicks, setClicks] = useState(0);
  return (
    <>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      <SaveButton label="save" />
    </>
  );
}

// (b) Reading a ref during render.
export function RenderCount() {
  const count = useRef(0);
  count.current += 1;
  return <p>rendered {count.current} times</p>;
}

// (c) A lowercase helper that returns JSX: not a component by name.
export function badge(text: string) {
  return <b>{text}</b>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Parent />));
for (let i = 0; i < 3; i++) await act(() => container.querySelector("button")?.click());
console.log("mount + 3 clicks:", renders);
await act(() => root.unmount());
await cleanup();
