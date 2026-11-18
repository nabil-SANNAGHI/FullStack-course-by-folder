// file: examples/2.1/render-commit.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const container = document.createElement("div");

function CartTotal({ cents }: { cents: number }) {
  // Demo only: reading the DOM during render shows what is committed so far.
  console.log(`render cents=${cents}, DOM now: ${JSON.stringify(container.innerHTML)}`);
  return <p className="total">Total: {cents} cents</p>;
}

const root = createRoot(container);
const element = <CartTotal cents={1999} />;
console.log("element created, DOM:", JSON.stringify(container.innerHTML));

await act(() => root.render(element));
console.log("after commit 1:", container.innerHTML);
const first = container.querySelector("p");

await act(() => root.render(<CartTotal cents={2498} />));
console.log("after commit 2:", container.innerHTML);
console.log("same <p> node:", container.querySelector("p") === first);

await act(() => root.unmount());
console.log("after unmount:", JSON.stringify(container.innerHTML));
await GlobalRegistrator.unregister();
