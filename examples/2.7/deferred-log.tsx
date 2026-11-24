// file: examples/2.7/deferred-log.tsx
import { cleanup, type } from "./dom.ts";
import { act, useDeferredValue, useState } from "react";
import { createRoot } from "react-dom/client";

const log: string[] = [];

function Search() {
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text); // lags behind `text` for one render
  log.push(`q=${text} d=${deferred}`);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}

// What if an initial value is given? Here the text starts filled in (from a link, say).
function SearchFromLink() {
  const [text, setText] = useState("linus");
  const deferred = useDeferredValue(text, ""); // first render uses "", then "linus"
  log.push(`q=${text} d=${deferred}`);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}

for (const Component of [Search, SearchFromLink]) {
  log.length = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Component />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  if (Component === Search) await act(() => type(input, "ab"));
  console.log(`${Component.name}: ${log.join(" | ")}`);
  await act(() => root.unmount());
}
await cleanup();
