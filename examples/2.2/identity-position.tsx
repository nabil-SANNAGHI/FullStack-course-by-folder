// file: examples/2.2/identity-position.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function NoteField({ hint }: { hint: string }) {
  const [mountHint] = useState(hint); // read only at mount (Chapter 2.3)
  return <input placeholder={hint} data-mount-hint={mountHint} />;
}

type PanelProps = { compact: boolean };

// One slot: both branches put a NoteField at the same place.
function TernaryPanel({ compact }: PanelProps): ReactNode {
  return (
    <div className="panel">
      <h2>Order A-1001</h2>
      {compact ? <NoteField hint="Note" /> : <NoteField hint="Packer note" />}
    </div>
  );
}

// Two slots: the NoteField moves from the third child to the second.
function AndAndPanel({ compact }: PanelProps): ReactNode {
  return (
    <div className="panel">
      <h2>Order A-1001</h2>
      {compact && <NoteField hint="Note" />}
      {!compact && <NoteField hint="Packer note" />}
    </div>
  );
}

// A hidden sibling before the field: `false` still holds its slot.
function SummaryPanel({ compact }: PanelProps): ReactNode {
  return (
    <div className="panel">
      {!compact && <p>3 lines, EUR 42.00</p>}
      <NoteField hint={compact ? "Note" : "Packer note"} />
    </div>
  );
}

async function tryPanel(name: string, Panel: (props: PanelProps) => ReactNode) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Panel compact={false} />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input rendered");
  input.value = "gift wrap the mug"; // what the user typed

  await act(() => root.render(<Panel compact />));
  const after = container.querySelector("input");
  console.log(
    `${name}: same <input>: ${after === input}, ` +
      `value: ${JSON.stringify(after?.value)}, ` +
      `mount hint: ${JSON.stringify(after?.dataset.mountHint)}`,
  );
  await act(() => root.unmount());
}

await tryPanel("ternary", TernaryPanel);
await tryPanel("and-and", AndAndPanel);
await tryPanel("summary", SummaryPanel);
await GlobalRegistrator.unregister();
