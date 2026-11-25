// file: examples/2.10/solutions/ex-profiler-log.tsx
import { cleanup } from "../dom.ts";
import { act, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "../render-log.ts";

const log = createRenderLog(); // one log, shared by both Profilers

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Profiler id="counter" onRender={log.onRender}>
      <button onClick={() => setCount(count + 1)}>clicked {count}</button>
    </Profiler>
  );
}

function Footer() {
  return (
    <Profiler id="footer" onRender={log.onRender}>
      <footer>Acme Orders</footer>
    </Profiler>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <Counter />
      <Footer />
    </>,
  ),
); // no <StrictMode>
for (let i = 0; i < 2; i++) await act(() => container.querySelector("button")?.click());
console.log(log.lines().join(" "));
console.log(container.querySelector("button")?.textContent);
await act(() => root.unmount());
await cleanup();
