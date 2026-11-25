// file: examples/2.9/uncached-snapshot.tsx
import { cleanup } from "./dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore } from "./external-store.ts";

const store = createExternalStore({ count: 0, note: "" });

// Broken: a new object on every call, so two calls are never Object.is-equal.
const getSnapshot = () => ({ count: store.getState().count });
console.log(`same snapshot twice? ${Object.is(getSnapshot(), getSnapshot())}`);

function BrokenBadge() {
  const { count } = useSyncExternalStore(store.subscribe, getSnapshot);
  return <span>{count} items</span>;
}
// Fixed: select a primitive (or return the stored object itself).
function FixedBadge() {
  const count = useSyncExternalStore(store.subscribe, () => store.getState().count);
  return <span>{count} items</span>;
}

for (const [title, Badge] of [["broken", BrokenBadge], ["fixed", FixedBadge]] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  try {
    await act(() => root.render(<Badge />));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`${title}: thrown: ${message.split(". ")[0]}`); // first sentence
  }
  console.log(`${title}: screen "${container.textContent}"`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
