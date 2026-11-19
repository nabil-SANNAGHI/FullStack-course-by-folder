// file: examples/2.4/effect-deps.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";

let log: string[] = []; // demo only

function NoArray({ label }: { label: string }) {
  useEffect(() => {
    log.push(`setup ${label}`);
    return () => {
      log.push(`cleanup ${label}`);
    };
  }); // no array: after every commit
  return null;
}
function EmptyArray({ label }: { label: string }) {
  useEffect(() => {
    log.push(`setup ${label}`);
    return () => {
      log.push(`cleanup ${label}`);
    };
  }, []); // after mount only; reads label anyway (stale, see Section 2.4.3)
  return null;
}
function LabelArray({ label }: { label: string }) {
  useEffect(() => {
    log.push(`setup ${label}`);
    return () => {
      log.push(`cleanup ${label}`);
    };
  }, [label]); // when label changed
  return null;
}

for (const Probe of [NoArray, EmptyArray, LabelArray]) {
  const root = createRoot(document.createElement("div"));
  console.log(`${Probe.name}:`);
  const steps = [["render a", "a"], ["render a", "a"], ["render b", "b"]] as const;
  for (const [step, label] of steps) {
    await act(() => root.render(<Probe label={label} />)); // no <StrictMode>
    console.log(`  ${step.padEnd(9)} ${log.join(", ") || "(nothing)"}`);
    log = [];
  }
  await act(() => root.unmount());
  console.log(`  ${"unmount".padEnd(9)} ${log.join(", ")}`);
  log = [];
}
await cleanup();
