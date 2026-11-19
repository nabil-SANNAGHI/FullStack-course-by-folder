// file: examples/2.3/hook-after-return.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Product = { id: string; name: string };

// Broken: the second useState is skipped while product is null.
function ProductPanel({ product }: { product: Product | null }) {
  const [expanded, setExpanded] = useState(false);
  if (product === null) return <p>Loading...</p>;
  const [qty, setQty] = useState(1);
  return (
    <section>
      <h3 onClick={() => setExpanded(!expanded)}>{product.name}</h3>
      <button onClick={() => setQty(qty + 1)}>Quantity: {qty}</button>
    </section>
  );
}

// Fixed: every hook runs on every render; the early return comes after them.
function FixedPanel({ product }: { product: Product | null }) {
  const [expanded, setExpanded] = useState(false);
  const [qty, setQty] = useState(1);
  if (product === null) return <p>Loading...</p>;
  return (
    <section>
      <h3 onClick={() => setExpanded(!expanded)}>{product.name}</h3>
      <button onClick={() => setQty(qty + 1)}>Quantity: {qty}</button>
    </section>
  );
}

const mug: Product = { id: "p-mug", name: "Mug" };
for (const Panel of [ProductPanel, FixedPanel]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Panel product={null} />));
  try {
    await act(() => root.render(<Panel product={mug} />));
  } catch (error) {
    console.log(`${Panel.name} caught: ${(error as Error).message}`);
  }
  console.log(`${Panel.name} shows: ${JSON.stringify(container.innerHTML)}`);
  await act(() => root.unmount());
}
await cleanup();
