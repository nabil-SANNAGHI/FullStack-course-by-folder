// file: examples/2.7/quiz/q5-deferred.tsx
import { cleanup, type } from "../dom.ts";
import { act, useDeferredValue, useState } from "react";
import { createRoot } from "react-dom/client";

const log: string[] = [];

function Search() {
  const [text, setText] = useState("mug");
  const deferred = useDeferredValue(text, "");
  log.push(`q=${text} d=${deferred}`);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Search />)); // no <StrictMode>
const input = container.querySelector("input");
if (input === null) throw new Error("no input");
await act(() => type(input, "mugs")); // one update
console.log(log.join(" | "));
await act(() => root.unmount());
await cleanup();
