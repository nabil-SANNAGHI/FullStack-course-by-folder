// file: examples/2.8/optimistic-outside.tsx
import { cleanup } from "./dom.ts";
import { act, useOptimistic } from "react";
import { createRoot } from "react-dom/client";

function Status() {
  const [status, setOptimisticStatus] = useOptimistic("open");
  console.log(`render: ${status}`);
  // Mistake: a plain click handler is not an Action.
  return <button onClick={() => setOptimisticStatus("closed")}>Close</button>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Status />));
await act(() => container.querySelector("button")?.click());
await act(() => root.unmount());
await cleanup();
