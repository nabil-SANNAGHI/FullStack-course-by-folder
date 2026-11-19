// file: examples/2.3/prop-copy.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

type PriceProps = { productId: string; priceCents: number };

// Broken: the prop is copied into state, and state reads its initial value only once.
function CopiedPrice({ priceCents }: PriceProps) {
  const [price] = useState(priceCents);
  return <p>copied: {price}</p>;
}

// Fixed: read the prop directly; it is always the current value.
function PropPrice({ priceCents }: PriceProps) {
  return <p>prop: {priceCents}</p>;
}

// When the component really needs its own editable copy (a draft that starts from
// the prop), keep the state and reset it with a key when the product changes.
function DraftPrice({ priceCents }: PriceProps) {
  const [draft, setDraft] = useState(priceCents);
  return (
    <p>
      draft: {draft} <button onClick={() => setDraft(draft + 50)}>+50</button>
    </p>
  );
}

function Prices(props: PriceProps) {
  return (
    <>
      <CopiedPrice {...props} />
      <PropPrice {...props} />
      <DraftPrice key={props.productId} {...props} />
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
const show = (step: string) => {
  const texts = [...container.querySelectorAll("p")].map((p) => p.textContent);
  console.log(`${step.padEnd(22)} ${texts.join(" | ")}`);
};
await act(() => root.render(<Prices productId="p-mug" priceCents={1200} />));
show("mug at 1200");
await act(() => container.querySelector("button")?.click());
show("draft +50");
await act(() => root.render(<Prices productId="p-mug" priceCents={1500} />));
show("mug price -> 1500");
await act(() => root.render(<Prices productId="p-lamp" priceCents={4550} />));
show("switch to lamp 4550");
await act(() => root.unmount());
await cleanup();
