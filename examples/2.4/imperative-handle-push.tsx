// file: examples/2.4/imperative-handle-push.tsx
import { cleanup } from "./dom.ts";
import { act, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createRoot } from "react-dom/client";

type ListHandle = { setItems: (items: string[]) => void };

// Broken: the parent pushes data in through a handle; the list keeps its own copy.
function PushedList({ ref }: { ref: Ref<ListHandle> }) {
  const [items, setItems] = useState<string[]>([]);
  useImperativeHandle(ref, () => ({ setItems }), []);
  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

function PushedCart() {
  const [lines, setLines] = useState(["mug", "lamp"]);
  const list = useRef<ListHandle>(null);
  return (
    <>
      <p>lines: {lines.length}</p>
      <button onClick={() => list.current?.setItems(lines)}>Load</button>
      <button onClick={() => setLines(["lamp"])}>Remove mug</button>
      <PushedList ref={list} />
    </>
  );
}

// Fixed: the list is a function of its props, so it cannot fall out of step.
function PropsList({ items }: { items: string[] }) {
  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

function PropsCart() {
  const [lines, setLines] = useState(["mug", "lamp"]);
  return (
    <>
      <p>lines: {lines.length}</p>
      <button onClick={() => setLines(["lamp"])}>Remove mug</button>
      <PropsList items={lines} />
    </>
  );
}

for (const Cart of [PushedCart, PropsCart]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Cart />)); // no <StrictMode>
  const button = (text: string) =>
    [...container.querySelectorAll("button")].find((b) => b.textContent === text);
  await act(() => button("Load")?.click()); // PropsCart has no Load button
  await act(() => button("Remove mug")?.click()); // nothing pushes the new lines
  const shown = [...container.querySelectorAll("li")].map((li) => li.textContent);
  const count = container.querySelector("p")?.textContent;
  console.log(`${Cart.name.padEnd(10)} header "${count}", list ${shown.join(", ")}`);
  await act(() => root.unmount());
}
await cleanup();
