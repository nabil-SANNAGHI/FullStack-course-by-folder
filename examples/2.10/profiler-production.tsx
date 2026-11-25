// file: examples/2.10/profiler-production.tsx
import { cleanup, sleep } from "./dom.ts";
import * as React from "react";
import { Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const log = createRenderLog();

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>clicked {count}</button>;
}

// No act(): production builds of React do not include it. sleep() lets React commit,
// and turning off the act environment silences the "not wrapped in act" warnings.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
root.render(
  <Profiler id="counter" onRender={log.onRender}>
    <Counter />
  </Profiler>,
);
await sleep(50);
for (let i = 0; i < 3; i++) {
  container.querySelector("button")?.click();
  await sleep(50);
}
console.log(`NODE_ENV=${process.env["NODE_ENV"] ?? "(unset)"}`);
console.log(`act available: ${typeof React.act === "function"}`);
console.log(`screen: ${container.textContent}, onRender calls: ${log.entries.length}`);
root.unmount();
await sleep(50); // let the unmount finish before the DOM is removed
await cleanup();
