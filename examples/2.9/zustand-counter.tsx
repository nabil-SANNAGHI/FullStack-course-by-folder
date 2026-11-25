// file: examples/2.9/zustand-counter.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";

type CounterState = { count: number; increment: () => void };

// create<T>()(initializer): the hook is also the store (getState, setState, ...).
const useCounterStore = create<CounterState>()((set) => ({
  count: 0,
  increment: () => set((s) => ({ count: s.count + 1 })), // merged into the state
}));

const renders = { display: 0, button: 0 }; // demo only
function CountDisplay() {
  renders.display += 1;
  return <output>{useCounterStore((s) => s.count)}</output>;
}
function IncrementButton() {
  renders.button += 1;
  const increment = useCounterStore((s) => s.increment); // same function forever
  return <button onClick={increment}>+1</button>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <CountDisplay />
      <IncrementButton />
    </>,
  ),
);
const button = container.querySelector("button");
const output = container.querySelector("output");
if (button === null || output === null) throw new Error("not rendered");
function report(label: string) {
  const counts = JSON.stringify(renders);
  console.log(`${`${label}:`.padEnd(8)} count ${output?.textContent}, renders ${counts}`);
}
report("mount");
for (const label of ["click 1", "click 2"]) {
  await act(() => button.click());
  report(label);
}
await act(() => useCounterStore.getState().increment()); // outside React
report("outside");
await act(() => root.unmount());
await cleanup();
