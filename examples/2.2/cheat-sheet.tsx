// file: examples/2.2/cheat-sheet.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, Fragment, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Line = { productId: string; name: string };
type Order = { id: string; note: string; lines: readonly Line[] };

// Define components at module level: a function created inside a render is a new
// type each time (types compare with ===), so its subtree remounts on every render.
function NoteEditor({ order }: { order: Order }) {
  const [draft] = useState(order.note); // read only at mount (Chapter 2.3)
  return <textarea aria-label="Packer note" defaultValue={draft} />;
}

type PageProps = { order: Order; urgent: boolean };

function OrderPage({ order, urgent }: PageProps): ReactNode {
  // Same type at the same place: React keeps the node and updates what differs.
  // A different type (<div> to <section>) rebuilds the subtree: vary props instead.
  return (
    <div className={urgent ? "page urgent" : "page"}>
      {/* Identity = type + slot (+ key). A `false` child still holds its slot. */}
      {urgent && <strong>urgent</strong>}
      <ul>
        {order.lines.map((line) => (
          // Key from the data: unique among siblings, stable; never index or random.
          // key is not a prop: pass the id again if the component needs it.
          <li key={line.productId} data-id={line.productId}>
            {line.name} <input aria-label={`Note for ${line.name}`} />
          </li>
        ))}
      </ul>
      <dl>
        {order.lines.map((line) => (
          // A Fragment adds no DOM node; in a map, write <Fragment key>, not <>.
          <Fragment key={line.productId}>
            <dt>{line.name}</dt>
            <dd>{line.productId}</dd>
          </Fragment>
        ))}
      </dl>
      {/* A changed key is a new component: its state and DOM nodes reset. */}
      <NoteEditor key={order.id} order={order} />
    </div>
  );
}

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement("div");
const root = createRoot(container);

function show(label: string): void {
  const notes = [...container.querySelectorAll("li")].map((li) => {
    const note = JSON.stringify(li.querySelector("input")?.value);
    return `${li.textContent?.trim()}=${note}`;
  });
  const draft = JSON.stringify(container.querySelector("textarea")?.value);
  console.log(`${label}: ${notes.join(", ")}; draft ${draft}`);
}

const mug = { productId: "p-mug", name: "Mug" };
const tea = { productId: "p-tea", name: "Tea" };
const lamp = { productId: "p-lamp", name: "Lamp" };
const a1001: Order = { id: "A-1001", note: "Gift wrap", lines: [mug, tea] };

await act(() => root.render(<OrderPage order={a1001} urgent={false} />));
const page = container.querySelector("div");
const editor = container.querySelector("textarea");
const mugInput = container.querySelector("input");
if (editor === null || mugInput === null) throw new Error("nothing rendered");
mugInput.value = "fragile"; // typed by the packer
editor.value = "Gift wrap, blue paper";
show("A-1001        ");

const inserted = { ...a1001, lines: [lamp, mug, tea] }; // insert at the top
await act(() => root.render(<OrderPage order={inserted} urgent />));
show("insert, urgent");
console.log(`same <div>: ${container.querySelector("div") === page}`);

const a1002: Order = { id: "A-1002", note: "", lines: [tea] }; // next order
await act(() => root.render(<OrderPage order={a1002} urgent={false} />));
show("A-1002        ");
console.log(`same <textarea>: ${container.querySelector("textarea") === editor}`);

await act(() => root.unmount());
await GlobalRegistrator.unregister();
