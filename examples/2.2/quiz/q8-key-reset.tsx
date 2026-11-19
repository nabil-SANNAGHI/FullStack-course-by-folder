// file: examples/2.2/quiz/q8-key-reset.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function Draft({ note }: { note: string }) {
  const [draft] = useState(note); // read only at mount (Chapter 2.3)
  return <p>{draft}</p>;
}

const container = document.createElement("div");
const root = createRoot(container);
const seen: string[] = [];
const steps = [
  { id: "A-1001", note: "gift wrap" },
  { id: "A-1001", note: "gift wrap, blue paper" },
  { id: "A-1002", note: "fragile" },
];
for (const order of steps) {
  await act(() => root.render(<Draft key={order.id} note={order.note} />));
  seen.push(container.textContent ?? "");
}
console.log(seen);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
