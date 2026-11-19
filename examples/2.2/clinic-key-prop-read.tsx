// file: examples/2.2/clinic-key-prop-read.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Line = { productId: string; name: string };

// Broken: `key` added to the props type to silence tsc (Section 2.2.4).
function CartRowBroken(props: { name: string; key?: string }) {
  return <li data-product-id={props.key}>{props.name}</li>;
}

// Fixed: the id the row needs is passed again under its own prop name.
function CartRow({ productId, name }: { productId: string; name: string }) {
  return <li data-product-id={productId}>{name}</li>;
}

function CartPreview({ lines, fixed }: { lines: readonly Line[]; fixed: boolean }) {
  return (
    <ul>
      {lines.map((line) =>
        fixed ? (
          <CartRow key={line.productId} productId={line.productId} name={line.name} />
        ) : (
          <CartRowBroken key={line.productId} name={line.name} />
        ),
      )}
    </ul>
  );
}

const lines = [{ productId: "p-mug", name: "Mug" }];
for (const fixed of [false, true]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<CartPreview lines={lines} fixed={fixed} />));
  console.log(`${fixed ? "fixed " : "broken"}: ${container.innerHTML}`);
  await act(() => root.unmount());
}
await GlobalRegistrator.unregister();
