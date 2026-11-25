// file: examples/2.9/subscribe-in-render.tsx
import { cleanup } from "./dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore, type Listener } from "./external-store.ts";

const store = createExternalStore(0);
const calls = { subscribe: 0, unsubscribe: 0 }; // demo only
function countedSubscribe(listener: Listener) {
  calls.subscribe += 1;
  const unsubscribe = store.subscribe(listener);
  return () => {
    calls.unsubscribe += 1;
    unsubscribe();
  };
}

// Broken: a new subscribe function on every render, so React resubscribes each time.
function InlineReader() {
  const subscribe = (listener: Listener) => countedSubscribe(listener);
  return <span>{useSyncExternalStore(subscribe, store.getState)}</span>;
}
// Fixed: one function, defined outside the component.
function StableReader() {
  return <span>{useSyncExternalStore(countedSubscribe, store.getState)}</span>;
}

const variants = [["inline", InlineReader], ["stable", StableReader]] as const;
for (const [title, Reader] of variants) {
  Object.assign(calls, { subscribe: 0, unsubscribe: 0 });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Reader />));
  for (let i = 1; i <= 3; i += 1) await act(() => store.setState(i));
  console.log(`${title}: 1 mount + 3 changes, calls ${JSON.stringify(calls)}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
