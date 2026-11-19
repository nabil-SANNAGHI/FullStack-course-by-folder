// file: examples/2.2/key-wrong-element.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Order = { id: string; note: string };

// Broken: the key sits on an inner <div>, below the state it should reset.
function OrderNoteEditor({ order }: { order: Order }) {
  const [draft] = useState(order.note); // read only at mount (Chapter 2.3)
  return (
    <section>
      <h3>Note for {order.id}</h3>
      <div key={order.id}>
        <textarea aria-label="Packer note" defaultValue={draft} />
      </div>
    </section>
  );
}

const a1001 = { id: "A-1001", note: "Gift wrap the mug" };
const a1002 = { id: "A-1002", note: "" };

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<OrderNoteEditor order={a1001} />));
const before = container.querySelector("textarea");
await act(() => root.render(<OrderNoteEditor order={a1002} />));
const after = container.querySelector("textarea");
console.log(container.querySelector("h3")?.textContent);
console.log(`textarea: ${JSON.stringify(after?.value)}`);
console.log(`same node: ${after === before}`);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
