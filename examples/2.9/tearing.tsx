// file: examples/2.9/tearing.tsx
import { cleanup, sleep } from "./dom.ts";
import { startTransition } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore, useStoreSelector } from "./external-store.ts";

// No act(): as in Section 2.7.4, React must yield between components like a browser.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });

const store = createExternalStore(0);

function slowWork() {
  const end = performance.now() + 3;
  while (performance.now() < end) {} // 3 ms of CPU work per cell
}
function DirectCell() {
  slowWork();
  return <span>{store.getState()}</span>; // reads the store, never subscribes
}
function SyncedCell() {
  const value = useStoreSelector(store, (state) => state);
  slowWork();
  return <span>{value}</span>;
}

for (const [title, Cell] of [["direct", DirectCell], ["synced", SyncedCell]] as const) {
  store.setState(0);
  const container = document.createElement("div");
  const root = createRoot(container);
  const cells = Array.from({ length: 40 }, (_, i) => <Cell key={i} />);
  startTransition(() => root.render(<>{cells}</>)); // about 120 ms, interruptible
  setTimeout(() => store.setState(1), 30); // the store changes mid-render
  await sleep(500);
  const values = [...container.querySelectorAll("span")].map((s) => s.textContent);
  const distinct = [...new Set(values)].sort().join(",");
  console.log(`${title}: cells ${values.length}, distinct values ${distinct}`);
  root.unmount();
}
await sleep(50);
await cleanup();
