// file: examples/2.4/effect-event.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useEffectEvent, useState } from "react";
import { createRoot } from "react-dom/client";

// Fake stock channel built on EventTarget; counts connections (demo only).
const channel = new EventTarget();
let connects = 0;
function connect(productId: string, onUpdate: (quantity: number) => void): () => void {
  connects += 1;
  const listener = (event: Event) => {
    if (event instanceof CustomEvent) onUpdate(Number(event.detail));
  };
  channel.addEventListener(productId, listener);
  return () => channel.removeEventListener(productId, listener);
}

type Props = { productId: string; locale: string };
const format = (quantity: number, locale: string) =>
  `${new Intl.NumberFormat(locale).format(quantity)} in stock`;

// Correct but wasteful: `locale` is listed, so a locale change reconnects.
function LocaleListed({ productId, locale }: Props) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    return connect(productId, (quantity) => setMessage(format(quantity, locale)));
  }, [productId, locale]);
  return <p>{message}</p>;
}

// Broken: `locale` silenced out of the list, so the listener keeps the first locale.
function LocaleSilenced({ productId, locale }: Props) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    return connect(productId, (quantity) => setMessage(format(quantity, locale)));
  }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps -- the mistake
  return <p>{message}</p>;
}

// Fixed: the Effect Event reads the latest locale and is not a dependency.
function LocaleEffectEvent({ productId, locale }: Props) {
  const [message, setMessage] = useState("");
  const onUpdate = useEffectEvent((quantity: number) => {
    setMessage(format(quantity, locale));
  });
  useEffect(() => {
    return connect(productId, (quantity) => onUpdate(quantity));
  }, [productId]);
  return <p>{message}</p>;
}

const send = (quantity: number) =>
  channel.dispatchEvent(new CustomEvent("mug", { detail: quantity }));

for (const Stock of [LocaleListed, LocaleSilenced, LocaleEffectEvent]) {
  connects = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Stock productId="mug" locale="en-US" />)); // no StrictMode
  await act(() => send(1234));
  const before = container.textContent;
  await act(() => root.render(<Stock productId="mug" locale="de-DE" />));
  await act(() => send(1234));
  console.log(`${Stock.name.padEnd(17)} connects ${connects}: `
    + `en-US "${before}", de-DE "${container.textContent}"`);
  await act(() => root.unmount());
}
await cleanup();
