// file: examples/2.9/counter-store.tsx
import { cleanup } from "./dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore } from "./external-store.ts";

const counter = createExternalStore(0); // module level: one store for the page
let renders = 0; // demo only

function Counter() {
  renders += 1;
  const count = useSyncExternalStore(counter.subscribe, counter.getState);
  return <button onClick={() => counter.setState(count + 1)}>count {count}</button>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Counter />));
const button = container.querySelector("button");
if (button === null) throw new Error("not rendered");
console.log(`mount:   ${button.textContent}, renders ${renders}`);
for (const label of ["click 1", "click 2"]) {
  await act(() => button.click());
  console.log(`${label}: ${button.textContent}, renders ${renders}`);
}
await act(() => counter.setState(counter.getState())); // same value: no notification
console.log(`same:    ${button.textContent}, renders ${renders}`);
await act(() => counter.setState(10)); // any code may write, not only components
console.log(`outside: ${button.textContent}, renders ${renders}`);
await act(() => root.unmount());
await cleanup();
