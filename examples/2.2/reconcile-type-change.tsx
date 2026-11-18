// file: examples/2.2/reconcile-type-change.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function NoteInput() {
  return <input aria-label="Packer note" />;
}

// Broken: the wrapper's type depends on the flag.
function BrokenPanel({ highlighted }: { highlighted: boolean }): ReactNode {
  return highlighted ? (
    <section className="panel">
      <NoteInput />
    </section>
  ) : (
    <div className="panel">
      <NoteInput />
    </div>
  );
}

// Fixed: the type stays a <div>; only the className changes.
function FixedPanel({ highlighted }: { highlighted: boolean }): ReactNode {
  return (
    <div className={highlighted ? "panel highlighted" : "panel"}>
      <NoteInput />
    </div>
  );
}

async function tryPanel(name: string, Panel: typeof FixedPanel): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Panel highlighted={false} />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input rendered");
  input.value = "gift wrap the mug"; // what the user typed

  await act(() => root.render(<Panel highlighted />));
  const after = container.querySelector("input");
  console.log(`${name}: ${container.innerHTML}`);
  console.log(`${name}: same <input>: ${after === input}`);
  console.log(`${name}: value now: ${JSON.stringify(after?.value)}`);
  await act(() => root.unmount());
}

await tryPanel("broken", BrokenPanel);
await tryPanel("fixed", FixedPanel);
await GlobalRegistrator.unregister();
