// file: examples/2.10/solutions/ex-memo-props.tsx
import { cleanup } from "../dom.ts";
import { act, memo, Profiler, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "../render-log.ts";

type Money = { cents: number; currency: string };
const log = createRenderLog();
const format = (cents: number, currency: string) =>
  `${(cents / 100).toFixed(2)} ${currency}`;

// The broken version: an object prop, compared by reference.
const PriceObject = memo(function PriceObject({ price }: { price: Money }) {
  return (
    <Profiler id="object" onRender={log.onRender}>
      <b>{format(price.cents, price.currency)}</b>
    </Profiler>
  );
});

// Fix 1: primitives compare by value.
const PricePrimitives = memo(function PricePrimitives(props: Money) {
  return (
    <Profiler id="primitive" onRender={log.onRender}>
      <b>{format(props.cents, props.currency)}</b>
    </Profiler>
  );
});

// Fix 2: one object created once, at module level, so the reference never changes.
const PRICE: Money = { cents: 1299, currency: "USD" };
const PriceConstant = memo(function PriceConstant({ price }: { price: Money }) {
  return (
    <Profiler id="constant" onRender={log.onRender}>
      <b>{format(price.cents, price.currency)}</b>
    </Profiler>
  );
});

function ProductCard() {
  const [clicks, setClicks] = useState(0);
  return (
    <>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      <PriceObject price={{ cents: 1299, currency: "USD" }} />
      <PricePrimitives cents={1299} currency="USD" />
      <PriceConstant price={PRICE} />
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<ProductCard />)); // no <StrictMode>
log.clear(); // count updates only
for (let i = 0; i < 3; i++) await act(() => container.querySelector("button")?.click());
console.log("renders in 3 clicks:", log.counts());
await act(() => root.unmount());
await cleanup();
