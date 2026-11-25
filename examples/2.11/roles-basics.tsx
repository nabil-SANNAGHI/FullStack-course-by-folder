// file: examples/2.11/roles-basics.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { accessibilityTree, nameOf, roleOf } from "./a11y.ts";

const add = () => console.log("added");

function Card() {
  return (
    <main>
      <h1>Widgets</h1>
      <button type="button" onClick={add}>Add Widget to cart</button>
      <div onClick={add}>Add Gadget to cart</div>
      <div role="button" onClick={add}>Add Gizmo to cart</div>
    </main>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Card />));
for (const el of container.querySelectorAll<HTMLElement>("main > :not(h1)")) {
  const tag = el.outerHTML.slice(0, el.outerHTML.indexOf(">") + 1);
  console.log(`${tag} role=${roleOf(el)} name="${nameOf(el)}" tabIndex=${el.tabIndex}`);
}
console.log(accessibilityTree(container));
await act(() => root.unmount());
await cleanup();
