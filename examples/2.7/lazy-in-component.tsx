// file: examples/2.7/lazy-in-component.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, lazy, Suspense, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";

function Notes() {
  const [count, setCount] = useState(0);
  return <button id="note" onClick={() => setCount(count + 1)}>notes {count}</button>;
}

type Loader = () => Promise<{ default: ComponentType }>;
let loads = 0;
// Stands in for import(): like a module, it resolves to the same Notes every time.
const loadNotes: Loader = () => {
  loads += 1;
  return sleep(50).then(() => ({ default: Notes }));
};
// Variation: resolves to a new wrapper component on every call.
const loadWrapped: Loader = () => {
  loads += 1;
  return sleep(50).then(() => ({ default: () => <Notes /> }));
};

// Broken: a new lazy component type on every render of the drawer.
function brokenDrawer(load: Loader) {
  return function BrokenDrawer() {
    const [renders, setRenders] = useState(0);
    const LazyNotes = lazy(load);
    return (
      <>
        <button id="drawer" onClick={() => setRenders(renders + 1)}>drawer</button>
        <Suspense fallback={<i>loading</i>}><LazyNotes /></Suspense>
      </>
    );
  };
}

// Fixed: declared once, at module top level.
const LazyNotes = lazy(loadNotes);
function FixedDrawer() {
  const [renders, setRenders] = useState(0);
  return (
    <>
      <button id="drawer" onClick={() => setRenders(renders + 1)}>drawer</button>
      <Suspense fallback={<i>loading</i>}><LazyNotes /></Suspense>
    </>
  );
}

const drawers = [
  ["broken, same component", brokenDrawer(loadNotes)],
  ["broken, new wrapper", brokenDrawer(loadWrapped)],
  ["fixed", FixedDrawer],
] as const;
for (const [label, Drawer] of drawers) {
  console.log(`${label}:`);
  loads = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  const click = (id: string) => act(() =>
    container.querySelector<HTMLButtonElement>(`#${id}`)?.click());
  // The notes area as text; a node React hid is marked (hidden).
  const notes = () => [...container.children].slice(1).map((el) =>
    el.getAttribute("style")?.includes("none") ? `(hidden) ${el.textContent}`
      : el.textContent).join(" | ");
  await act(() => root.render(<Drawer />));
  await act(() => sleep(100));
  await click("note");
  await click("note");
  for (let i = 1; i <= 2; i += 1) {
    await click("drawer"); // an unrelated re-render of the parent
    console.log(`  drawer click ${i}: ${notes()}`);
    await act(() => sleep(100));
    console.log(`  100 ms later:   ${notes()} (loads: ${loads})`);
  }
  await act(() => root.unmount());
}
await cleanup();
