// file: examples/2.4/clinic-effect-log.tsx
import { cleanup } from "./dom.ts";
import { act, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";

let log: string[] = []; // demo only

function OrderFeed({ orderId, note }: { orderId: string; note: string }) {
  useEffect(() => {
    log.push(`setup ${orderId}`); // debug log: one line per setup
    return () => {
      log.push(`cleanup ${orderId}`); // debug log: one line per cleanup
    };
  }, [orderId]);
  return <p>{orderId} {note}</p>;
}

const root = createRoot(document.createElement("div"));
const show = (orderId: string, note: string) =>
  root.render(<StrictMode><OrderFeed orderId={orderId} note={note} /></StrictMode>);
const steps: [string, () => void][] = [
  ["mount A-1", () => show("A-1", "")],
  ["note changes", () => show("A-1", "gift")],
  ["switch to B-2", () => show("B-2", "")],
  ["unmount", () => root.unmount()],
];
for (const [name, step] of steps) {
  await act(step);
  console.log(`${name.padEnd(13)} -> ${log.join(", ") || "(nothing)"}`);
  log = [];
}
await cleanup();
