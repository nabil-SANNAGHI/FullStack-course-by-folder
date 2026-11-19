// file: examples/2.2/key-reset.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Order = { id: string; note: string };

// The draft starts from the order's saved note; useState reads it only at mount.
function OrderNoteEditor({ order }: { order: Order }) {
  const [draft] = useState(order.note); // read only at mount (Chapter 2.3)
  return (
    <section data-draft={draft}>
      <h3>Note for {order.id}</h3>
      <textarea aria-label="Packer note" defaultValue={draft} />
    </section>
  );
}

// Broken: the same editor stays mounted when the open order changes.
function UnkeyedPage({ order }: { order: Order }): ReactNode {
  return <OrderNoteEditor order={order} />;
}

// Fixed: a new order id is a new identity, so React mounts a fresh editor.
function KeyedPage({ order }: { order: Order }): ReactNode {
  return <OrderNoteEditor key={order.id} order={order} />;
}

const a1001 = { id: "A-1001", note: "Gift wrap the mug" };
const a1002 = { id: "A-1002", note: "" };

async function trySwitch(name: string, Page: (props: { order: Order }) => ReactNode) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Page order={a1001} />));
  const before = container.querySelector("textarea");
  if (before === null) throw new Error("no textarea rendered");
  before.value = "Gift wrap the mug, blue paper"; // the user edits the draft

  await act(() => root.render(<Page order={a1002} />)); // open the next order
  const after = container.querySelector("textarea");
  const draft = container.querySelector("section")?.dataset.draft;
  console.log(`${name}: ${container.querySelector("h3")?.textContent}`);
  console.log(`  draft state: ${JSON.stringify(draft)}`);
  console.log(`  textarea:    ${JSON.stringify(after?.value)}`);
  console.log(`  same node:   ${after === before}`);
  await act(() => root.unmount());
}

await trySwitch("without key", UnkeyedPage);
await trySwitch("with key   ", KeyedPage);
await GlobalRegistrator.unregister();
