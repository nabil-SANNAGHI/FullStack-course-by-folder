// file: examples/2.4/effect-title.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

function CartBadge() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    document.title = `Cart (${count})`; // runs after React commits, not during render
  }, [count]);
  return <button onClick={() => setCount(count + 1)}>Add</button>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<CartBadge />)); // no <StrictMode>
console.log(`after mount: ${document.title}`);
await act(() => container.querySelector("button")?.click());
console.log(`after click: ${document.title}`);
await act(() => root.unmount());
await cleanup();
