// file: examples/2.10/quiz/q1-inline-handler.tsx
import { cleanup } from "../dom.ts";
import { act, memo, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "../render-log.ts";

const log = createRenderLog();

const Title = memo(function Title({ text }: { text: string }) {
  return <Profiler id="title" onRender={log.onRender}><h2>{text}</h2></Profiler>;
});
const Refresh = memo(function Refresh({ onClick }: { onClick: () => void }) {
  return (
    <Profiler id="refresh" onRender={log.onRender}>
      <button className="refresh" onClick={onClick}>Refresh</button>
    </Profiler>
  );
});

function Panel() {
  const [count, setCount] = useState(0);
  return (
    <Profiler id="panel" onRender={log.onRender}>
      <button className="add" onClick={() => setCount(count + 1)}>{count}</button>
      <Title text="Orders" />
      <Refresh onClick={() => console.log("reload")} />
    </Profiler>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Panel />)); // no <StrictMode>
log.clear();
await act(() => container.querySelector<HTMLButtonElement>(".add")?.click());
console.log(log.lines().join(" "));
await act(() => root.unmount());
await cleanup();
