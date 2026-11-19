// file: examples/2.3/selected-id.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type Product = Readonly<{ id: string; name: string; priceCents: number }>;
const catalog: readonly Product[] = [
  { id: "p-mug", name: "Acme mug", priceCents: 1200 },
  { id: "p-lamp", name: "Acme lamp", priceCents: 4550 },
];
const raise = (p: Product): Product => ({ ...p, priceCents: p.priceCents + 100 });

type ViewProps = {
  products: readonly Product[];
  selected: Product | undefined;
  onSelect: (product: Product) => void;
  onRaise: () => void;
};
function View({ products, selected, onSelect, onRaise }: ViewProps) {
  return (
    <>
      {products.map((p) => (
        <button key={p.id} onClick={() => onSelect(p)}>
          {p.name}
        </button>
      ))}
      <button onClick={onRaise}>Raise prices</button>
      <p>list: {products.map((p) => `${p.name} ${p.priceCents}`).join(", ")}</p>
      <p>detail: {selected ? `${selected.name} ${selected.priceCents}` : "none"}</p>
    </>
  );
}

// Broken: a copy of the selected object duplicates data already in the list.
function SelectedCopy() {
  const [products, setProducts] = useState(catalog);
  const [selected, setSelected] = useState<Product | undefined>(undefined);
  return (
    <View
      products={products}
      selected={selected}
      onSelect={setSelected}
      onRaise={() => setProducts(products.map(raise))}
    />
  );
}

// Fixed: store only the id and look the product up during render.
function SelectedId() {
  const [products, setProducts] = useState(catalog);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = products.find((p) => p.id === selectedId); // derived
  return (
    <View
      products={products}
      selected={selected}
      onSelect={(p) => setSelectedId(p.id)}
      onRaise={() => setProducts(products.map(raise))}
    />
  );
}

for (const Picker of [SelectedCopy, SelectedId]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Picker />)); // no <StrictMode>
  const [mug, , raiseButton] = container.querySelectorAll("button");
  if (mug === undefined || raiseButton === undefined) throw new Error("no buttons");
  await act(() => mug.click());
  await act(() => raiseButton.click());
  console.log(`${Picker.name}: select mug, raise prices`);
  for (const p of container.querySelectorAll("p")) console.log(`  ${p.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
