// file: examples/2.2/solutions/ex-compact-panel.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function NoteField() {
  return <input aria-label="Packer note" />;
}

// Every child keeps its slot: only the heading's type and the className change.
function OrderPanel({ compact }: { compact: boolean }) {
  return (
    <div className={compact ? "panel panel-compact" : "panel"}>
      {compact ? <h4>A-1001</h4> : <h2>Order A-1001</h2>}
      {!compact && <p>2 lines, ships Monday</p>}
      <NoteField />
    </div>
  );
}

const container = document.createElement("div");
document.body.append(container); // focus needs a node in the document
const root = createRoot(container);
await act(() => root.render(<OrderPanel compact={false} />));
const before = container.querySelector("input");
if (before === null) throw new Error("no input rendered");
before.value = "fragile";
before.focus();

await act(() => root.render(<OrderPanel compact={true} />));
const after = container.querySelector("input");
console.log(container.innerHTML);
console.log(`same node: ${after === before}`);
console.log(`value:     ${JSON.stringify(after?.value)}`);
console.log(`focused:   ${document.activeElement === after}`);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
