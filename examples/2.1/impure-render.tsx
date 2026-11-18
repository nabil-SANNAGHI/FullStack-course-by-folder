// file: examples/2.1/impure-render.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { setTimeout } from "node:timers/promises";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let nextLine = 1; // module-level: it existed before any render

function CartLine({ name }: { name: string }) {
  const line = nextLine++; // impure: changes a value from outside the render
  return <li>{`${line}. ${name}`}</li>;
}

function Cart() {
  return (
    <ul>
      <CartLine name="Mug" />
      <CartLine name="Lamp" />
    </ul>
  );
}

// act exists only in development builds; production waits for React instead.
async function commit(work: () => void): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    work();
    await setTimeout(50);
  } else {
    await act(work);
  }
}

async function show(label: string, tree: ReactNode): Promise<void> {
  nextLine = 1;
  const container = document.createElement("div");
  const root = createRoot(container);
  await commit(() => root.render(tree));
  const lines = Array.from(container.querySelectorAll("li"), (li) => li.textContent);
  console.log(`${label}: ${lines.join(", ")} (nextLine=${nextLine})`);
  await commit(() => root.unmount());
}

await show("plain ", <Cart />);
await show("strict", <StrictMode><Cart /></StrictMode>);
await GlobalRegistrator.unregister();
