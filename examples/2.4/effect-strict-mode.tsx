// file: examples/2.4/effect-strict-mode.tsx
import { cleanup } from "./dom.ts";
import { act, StrictMode, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

let log: string[] = []; // demo only

function Connection() {
  useEffect(() => {
    log.push("connect");
    return () => {
      log.push("disconnect");
    };
  }, []);
  return null;
}

const trees: [string, ReactNode][] = [
  ["without StrictMode", <Connection />],
  ["with StrictMode", <StrictMode><Connection /></StrictMode>],
];
for (const [name, tree] of trees) {
  const root = createRoot(document.createElement("div"));
  await act(() => root.render(tree));
  console.log(`${name.padEnd(18)} mount:   ${log.join(", ")}`);
  log = [];
  await act(() => root.unmount());
  console.log(`${name.padEnd(18)} unmount: ${log.join(", ")}`);
  log = [];
}
await cleanup();
