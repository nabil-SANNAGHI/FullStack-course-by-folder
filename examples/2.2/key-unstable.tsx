// file: examples/2.2/key-unstable.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Order = { id: string; note: string; savedAt: string };

function OrderNoteEditor({ order }: { order: Order }) {
  const [draft] = useState(order.note); // read only at mount (Chapter 2.3)
  return <textarea aria-label={`Note for ${order.id}`} defaultValue={draft} />;
}

// Broken: savedAt changes on every autosave, so every autosave remounts.
function VolatilePage({ order }: { order: Order }): ReactNode {
  return <OrderNoteEditor key={`${order.id}:${order.savedAt}`} order={order} />;
}

// Fixed: the key names the entity only.
function StablePage({ order }: { order: Order }): ReactNode {
  return <OrderNoteEditor key={order.id} order={order} />;
}

async function tryAutosave(name: string, Page: (props: { order: Order }) => ReactNode) {
  const container = document.createElement("div");
  document.body.append(container); // focus needs a node in the document
  const root = createRoot(container);
  const saved = { id: "A-1001", note: "Gift wrap", savedAt: "10:00:00" };
  await act(() => root.render(<Page order={saved} />));
  const textarea = container.querySelector("textarea");
  if (textarea === null) throw new Error("no textarea rendered");
  textarea.focus();
  textarea.value = "Gift wrap the mug, blue"; // typed after the last save

  // The autosave stored "Gift wrap the mug" and re-renders with a new timestamp.
  const autosaved = { ...saved, note: "Gift wrap the mug", savedAt: "10:00:05" };
  await act(() => root.render(<Page order={autosaved} />));
  const after = container.querySelector("textarea");
  console.log(
    `${name}: value ${JSON.stringify(after?.value)}, ` +
      `focused: ${document.activeElement === after}, ` +
      `same node: ${after === textarea}`,
  );
  await act(() => root.unmount());
  container.remove();
}

await tryAutosave("id:savedAt key", VolatilePage);
await tryAutosave("id key        ", StablePage);
await GlobalRegistrator.unregister();
