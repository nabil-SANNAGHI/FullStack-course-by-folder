// file: examples/2.4/flush-sync-focus.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

type Props = { useFlushSync: boolean };

// "Add" appends a line and focuses its new quantity input in the same click.
function Cart({ useFlushSync }: Props) {
  const [lines, setLines] = useState<string[]>([]);
  const inputs = useRef(new Map<string, HTMLInputElement>());

  function add(id: string) {
    const update = () => setLines((current) => [...current, id]);
    if (useFlushSync) flushSync(update); // render and commit now, before the next line
    else update(); // queued: the new input does not exist yet
    const input = inputs.current.get(id);
    console.log(`  in handler: input for ${id} ${input ? "found" : "not found"}`);
    input?.focus();
  }

  return (
    <>
      {lines.map((id) => (
        <input key={id} aria-label={id} ref={(node) => {
          if (node) inputs.current.set(id, node);
          return () => {
            inputs.current.delete(id);
          };
        }} />
      ))}
      <button onClick={() => add("mug")}>Add mug</button>
    </>
  );
}

for (const useFlushSync of [false, true]) {
  console.log(`useFlushSync ${useFlushSync}`);
  const container = document.createElement("div");
  document.body.append(container); // focus needs nodes attached to the document
  const root = createRoot(container);
  await act(() => root.render(<Cart useFlushSync={useFlushSync} />)); // no StrictMode
  await act(() => container.querySelector("button")?.click());
  const label = document.activeElement?.getAttribute("aria-label") ?? "none";
  console.log(`  after click: focused ${document.activeElement?.tagName} ${label}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
