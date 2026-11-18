// file: examples/2.2/identity-nested-definition.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type FormProps = { orderId: string; lineCount: number };

// Broken: NoteInput is created anew each time BrokenForm renders.
function BrokenForm({ orderId, lineCount }: FormProps): ReactNode {
  function NoteInput() {
    return <input aria-label={`Note for ${orderId}`} />;
  }
  return (
    <form>
      <p>{lineCount} lines</p>
      <NoteInput />
    </form>
  );
}

// Fixed: one NoteInput function for the whole module; data arrives as props.
function NoteInput({ orderId }: { orderId: string }) {
  return <input aria-label={`Note for ${orderId}`} />;
}

function FixedForm({ orderId, lineCount }: FormProps): ReactNode {
  return (
    <form>
      <p>{lineCount} lines</p>
      <NoteInput orderId={orderId} />
    </form>
  );
}

async function tryForm(name: string, Form: (props: FormProps) => ReactNode) {
  const container = document.createElement("div");
  document.body.append(container); // focus needs a node inside the document
  const root = createRoot(container);
  await act(() => root.render(<Form orderId="A-1001" lineCount={3} />));
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input rendered");
  input.focus();
  input.value = "gift wrap"; // the user is typing
  console.log(`${name}: focused before: ${document.activeElement === input}`);

  await act(() => root.render(<Form orderId="A-1001" lineCount={4} />));
  const after = container.querySelector("input");
  console.log(
    `${name}: same <input>: ${after === input}, ` +
      `value: ${JSON.stringify(after?.value)}, ` +
      `focused: ${document.activeElement === after}, ` +
      `active element: ${document.activeElement?.tagName}`,
  );
  await act(() => root.unmount());
  container.remove();
}

await tryForm("broken", BrokenForm);
await tryForm("fixed", FixedForm);
await GlobalRegistrator.unregister();
