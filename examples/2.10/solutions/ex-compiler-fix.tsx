// file: examples/2.10/solutions/ex-compiler-fix.tsx
// The given panel did `renders.panel++` (a module counter) and read `ref.current`
// during render, so the compiler skipped it. Both are gone: Profilers count renders.
import { cleanup } from "../dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "../render-log.ts";

const log = createRenderLog();

function Badge({ label }: { label: string }) {
  return <Profiler id="badge" onRender={log.onRender}><i>{label}</i></Profiler>;
}

function Panel() {
  const [clicks, setClicks] = useState(0); // state, not a ref, for what the screen shows
  return (
    <Profiler id="panel" onRender={log.onRender}>
      <button onClick={() => setClicks(clicks + 1)}>saved {clicks} times</button>
      <Badge label="draft" />
    </Profiler>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Panel />)); // no <StrictMode>
log.clear();
for (let i = 0; i < 3; i++) await act(() => container.querySelector("button")?.click());
console.log("renders in 3 clicks:", log.counts());
await act(() => root.unmount());
await cleanup();
