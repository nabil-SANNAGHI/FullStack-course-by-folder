// file: examples/2.4/ref-callback-map.tsx
import { cleanup } from "./dom.ts";
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";

type Props = { lines: string[] };
let report = ""; // demo only: what the Report button saw

function describe(nodes: Map<string, HTMLInputElement>): string {
  const ids = [...nodes].map(([id, node]) => (node.isConnected ? id : `${id} (gone)`));
  return `map size ${nodes.size}: ${ids.join(", ")}`;
}

// One ref callback per line registers its input in a Map; no hook per line.
function CartLines({ lines }: Props) {
  const nodes = useRef(new Map<string, HTMLInputElement>());
  return (
    <>
      {lines.map((id) => (
        <input key={id} aria-label={id} ref={(node) => {
          if (node) nodes.current.set(id, node);
          return () => {
            nodes.current.delete(id); // React 19: runs when the node detaches
          };
        }} />
      ))}
      <button onClick={() => (report = describe(nodes.current))}>Report</button>
    </>
  );
}

// What if the callback returns no cleanup? React calls it with null on detach,
// and this version ignores null, so the removed input stays in the Map.
function CartLinesNoCleanup({ lines }: Props) {
  const nodes = useRef(new Map<string, HTMLInputElement>());
  return (
    <>
      {lines.map((id) => (
        <input key={id} aria-label={id} ref={(node) => {
          if (node !== null) nodes.current.set(id, node);
        }} />
      ))}
      <button onClick={() => (report = describe(nodes.current))}>Report</button>
    </>
  );
}

for (const Lines of [CartLines, CartLinesNoCleanup]) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Lines lines={["mug", "lamp", "tray"]} />)); // not strict
  await act(() => root.render(<Lines lines={["mug", "tray"]} />)); // the lamp is removed
  await act(() => container.querySelector("button")?.click());
  console.log(`${Lines.name.padEnd(18)} ${report}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
