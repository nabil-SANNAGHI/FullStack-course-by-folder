// file: examples/2.7/deferred-object.tsx
import { cleanup } from "./dom.ts";
import { act, useDeferredValue, useState } from "react";
import { createRoot } from "react-dom/client";

let renders = 0;

// Broken: a new object on every render is never equal (Object.is) to the last one.
function BrokenFilter() {
  const [text] = useState("lin");
  const [clicks, setClicks] = useState(0);
  const deferred = useDeferredValue({ text });
  renders += 1;
  return <button onClick={() => setClicks(clicks + 1)}>{deferred.text}</button>;
}

// Fixed: defer the primitive; build objects from it afterwards if needed.
function FixedFilter() {
  const [text] = useState("lin");
  const [clicks, setClicks] = useState(0);
  const deferred = useDeferredValue(text);
  renders += 1;
  return <button onClick={() => setClicks(clicks + 1)}>{deferred}</button>;
}

for (const Filter of [BrokenFilter, FixedFilter]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Filter />));
  renders = 0;
  for (let i = 0; i < 3; i += 1) {
    await act(() => container.querySelector("button")?.click()); // unrelated update
  }
  console.log(`${Filter.name}: 3 clicks, ${renders} renders`);
  await act(() => root.unmount());
}
await cleanup();
