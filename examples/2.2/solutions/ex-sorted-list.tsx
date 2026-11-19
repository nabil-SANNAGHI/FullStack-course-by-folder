// file: examples/2.2/solutions/ex-sorted-list.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Product = { id: string; name: string; priceCents: number };
type ListProps = { products: readonly Product[] };

const products: readonly Product[] = [
  { id: "p-mug", name: "Mug", priceCents: 1250 },
  { id: "p-lamp", name: "Lamp", priceCents: 3900 },
  { id: "p-tea", name: "Tea", priceCents: 800 },
];
const ascending = products.toSorted((a, b) => a.priceCents - b.priceCents);
const descending = ascending.toReversed();

// Broken: the key is the position, so key 0 is "whatever is first".
function IndexKeyed({ products }: ListProps): ReactNode {
  return <ul>{products.map((p, i) => <li key={i}>{p.name}</li>)}</ul>;
}

// Fixed: the key is the product's id, so each <li> follows its product.
function IdKeyed({ products }: ListProps): ReactNode {
  return <ul>{products.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}

function liWithText(container: HTMLElement, text: string): Element | undefined {
  return [...container.querySelectorAll("li")].find((li) => li.textContent === text);
}

async function trySort(label: string, List: (props: ListProps) => ReactNode) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<List products={ascending} />));
  const teaBefore = liWithText(container, "Tea"); // cheapest, first
  await act(() => root.render(<List products={descending} />));
  const teaAfter = liWithText(container, "Tea"); // now last
  console.log(`${label}: same node ${teaBefore === teaAfter},`
    + ` old Tea node shows ${teaBefore?.textContent}`);
  await act(() => root.unmount());
}

await trySort("index keys", IndexKeyed);
await trySort("id keys   ", IdKeyed);
await GlobalRegistrator.unregister();
