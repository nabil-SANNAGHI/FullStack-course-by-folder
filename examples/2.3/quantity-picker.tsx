// file: examples/2.3/quantity-picker.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Product = { id: string; name: string; stock: number };

let initializerCalls = 0; // demo only: counts how often React calls the initializer
function initialQuantity(product: Product): number {
  initializerCalls += 1;
  return product.stock > 0 ? 1 : 0;
}

function QuantityPicker({ product }: { product: Product }) {
  const [qty, setQty] = useState(() => initialQuantity(product)); // lazy initializer
  return (
    <section data-id={product.id}>
      <h3>{product.name}</h3>
      <button onClick={() => setQty(Math.max(1, qty - 1))}>-</button>
      <output>{qty}</output>
      <button onClick={() => setQty(Math.min(product.stock, qty + 1))}>+</button>
    </section>
  );
}

const products: Product[] = [
  { id: "p-mug", name: "Acme mug", stock: 5 },
  { id: "p-tee", name: "Acme tee", stock: 2 },
];
const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render(products.map((p) => <QuantityPicker key={p.id} product={p} />)),
);

function press(id: string, label: "-" | "+") {
  const buttons = container.querySelectorAll(`[data-id="${id}"] button`);
  const button = [...buttons].find((b) => b.textContent === label);
  if (button === undefined) throw new Error(`no ${label} button in ${id}`);
  return act(() => (button as HTMLButtonElement).click());
}
function show(step: string) {
  const values = [...container.querySelectorAll("output")].map((o) => o.textContent);
  console.log(`${step.padEnd(14)} mug: ${values[0]}, tee: ${values[1]}`);
}

show("mounted");
await press("p-mug", "+");
await press("p-mug", "+");
show("mug + twice");
await press("p-tee", "+");
await press("p-tee", "+");
show("tee + twice");
await press("p-mug", "-");
show("mug - once");
console.log(`initializer calls: ${initializerCalls}`);
await act(() => root.unmount());
await cleanup();
