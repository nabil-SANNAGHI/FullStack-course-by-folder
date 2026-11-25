// file: examples/2.10/memo-basics.tsx
import { cleanup } from "./dom.ts";
import { act, memo, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const log = createRenderLog();

// The Profiler sits inside the component, so it reports only when Label's body runs.
function Label({ id, text }: { id: string; text: string }) {
  return (
    <Profiler id={id} onRender={log.onRender}>
      <p>{text}</p>
    </Profiler>
  );
}
const MemoLabel = memo(Label);

function Parent() {
  const [count, setCount] = useState(0);
  return (
    <section>
      <button onClick={() => setCount(count + 1)}>clicked {count}</button>
      <Label id="plain" text="Order history" />
      <MemoLabel id="memo" text="Order history" />
      <Profiler id="outside-memo" onRender={log.onRender}>
        <MemoLabel id="memo-2" text="Order history" />
      </Profiler>
    </section>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Parent />));
console.log(`mount:   ${log.lines().join(" ")}`);
const button = container.querySelector("button");
if (button === null) throw new Error("not rendered");
for (let i = 1; i <= 3; i++) {
  log.clear();
  await act(() => button.click());
  console.log(`click ${i}: ${log.lines().join(" ")}`);
}
await act(() => root.unmount());
await cleanup();
