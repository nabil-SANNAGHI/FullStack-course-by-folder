// file: examples/2.2/fragment-identity.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function Child({ label }: { label: string }) {
  const [mountLabel] = useState(label); // read only at mount (Chapter 2.3)
  return <i>{mountLabel}</i>;
}

// Each shape returns the same Child, wrapped differently.
const shapes = {
  "<Child />": (label: string) => <Child label={label} />,
  "<><Child /></>": (label: string) => (
    <>
      <Child label={label} />
    </>
  ),
  "[<Child />]": (label: string) => [<Child label={label} />], // no key on purpose
  "[<Child key>]": (label: string) => [<Child key="c" label={label} />],
  "<><><Child /></></>": (label: string) => (
    <>
      <>
        <Child label={label} />
      </>
    </>
  ),
} satisfies Record<string, (label: string) => ReactNode>;
type Shape = keyof typeof shapes;

function Holder({ shape, label }: { shape: Shape; label: string }): ReactNode {
  return shapes[shape](label);
}

async function change(from: Shape, to: Shape): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Holder shape={from} label="first" />));
  const before = container.querySelector("i");
  await act(() => root.render(<Holder shape={to} label="second" />));
  const after = container.querySelector("i");
  const result = after?.textContent === "first" ? "kept" : "reset";
  console.log(`${from} -> ${to}: ${result}, same node: ${after === before}`);
  await act(() => root.unmount());
}

await change("<Child />", "<><Child /></>");
await change("<><Child /></>", "[<Child />]");
await change("<><Child /></>", "[<Child key>]");
await change("<><Child /></>", "<><><Child /></></>");
await GlobalRegistrator.unregister();
