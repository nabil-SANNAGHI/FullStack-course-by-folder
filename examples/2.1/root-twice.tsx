// file: examples/2.1/root-twice.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const originalError = console.error;
console.error = (message: unknown) => {
  console.log("console.error:", String(message));
};

function CartTotal({ cents }: { cents: number }) {
  return <p>Total: {cents} cents</p>;
}

// Broken: a new root for every update.
const container = document.createElement("div");
await act(() => createRoot(container).render(<CartTotal cents={1999} />));
const first = container.querySelector("p");
await act(() => createRoot(container).render(<CartTotal cents={2498} />));
console.log("broken:", container.innerHTML);
console.log("broken, same <p> node:", container.querySelector("p") === first);

// Fixed: one root, created once, rendered again with new props.
const fixedContainer = document.createElement("div");
const root: Root = createRoot(fixedContainer);
await act(() => root.render(<CartTotal cents={1999} />));
const fixedFirst = fixedContainer.querySelector("p");
await act(() => root.render(<CartTotal cents={2498} />));
console.log("fixed:", fixedContainer.innerHTML);
console.log("fixed, same <p> node:", fixedContainer.querySelector("p") === fixedFirst);

await act(() => root.unmount());
console.error = originalError;
await GlobalRegistrator.unregister();
