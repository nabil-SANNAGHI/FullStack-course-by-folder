// file: examples/2.2/clinic-key-inside-child.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Line = { productId: string; name: string };

// Broken: the key sits on the <li> inside the row, not on the element in the array.
function CartRowBroken({ line }: { line: Line }) {
  return <li key={line.productId}>{line.name}</li>;
}

function CartPreviewBroken({ lines }: { lines: readonly Line[] }) {
  return <ul>{lines.map((line) => <CartRowBroken line={line} />)}</ul>;
}

// Fixed: the row has no key of its own; the map puts the key on <CartRow>.
function CartRow({ line }: { line: Line }) {
  return <li>{line.name}</li>;
}

function CartPreview({ lines }: { lines: readonly Line[] }) {
  return <ul>{lines.map((line) => <CartRow key={line.productId} line={line} />)}</ul>;
}

const lines = [
  { productId: "p-mug", name: "Mug" },
  { productId: "p-tea", name: "Tea" },
];

async function show(label: string, tree: ReactNode): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(tree));
  console.log(`${label}: ${container.innerHTML}`);
  await act(() => root.unmount());
}

await show("broken", <CartPreviewBroken lines={lines} />);
await show("fixed ", <CartPreview lines={lines} />);
await GlobalRegistrator.unregister();
