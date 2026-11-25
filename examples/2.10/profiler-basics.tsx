// file: examples/2.10/profiler-basics.tsx
import { cleanup } from "./dom.ts";
import { act, Profiler, StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const log = createRenderLog();

function Child() {
  return <p>static text</p>;
}

function Parent() {
  const [count, setCount] = useState(0);
  return (
    <section>
      <button onClick={() => setCount(count + 1)}>clicked {count}</button>
      <Profiler id="child" onRender={log.onRender}>
        <Child />
      </Profiler>
    </section>
  );
}

function Footer() {
  return <footer>no state here</footer>;
}

function App() {
  return (
    <>
      <Profiler id="parent" onRender={log.onRender}>
        <Parent />
      </Profiler>
      <Profiler id="footer" onRender={log.onRender}>
        <Footer />
      </Profiler>
    </>
  );
}

// Mounts App, clicks three times, and returns the log lines of each commit step.
async function run(wrap: (app: ReactNode) => ReactNode): Promise<string[]> {
  const steps: string[] = [];
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(wrap(<App />)));
  steps.push(`mount:   ${log.lines().join(" ")}`);
  const button = container.querySelector("button");
  if (button === null) throw new Error("not rendered");
  for (let i = 1; i <= 3; i++) {
    log.clear();
    await act(() => button.click());
    steps.push(`click ${i}: ${log.lines().join(" ")}`);
  }
  await act(() => root.unmount());
  log.clear();
  return steps;
}

const plain = await run((app) => app);
console.log(plain.join("\n"));
const strict = await run((app) => <StrictMode>{app}</StrictMode>);
console.log(`same log under StrictMode: ${strict.join() === plain.join()}`);
await cleanup();
