// file: examples/2.1/pure-render.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function CartLine({ line, name }: { line: number; name: string }) {
  return <li>{`${line}. ${name}`}</li>; // output depends on props only
}

function Cart({ names }: { names: readonly string[] }) {
  const rows: ReactNode[] = []; // local mutation: created by this render, so fine
  names.forEach((name, index) => {
    rows.push(<CartLine key={name} line={index + 1} name={name} />);
  });
  return <ul>{rows}</ul>;
}

async function show(label: string, tree: ReactNode): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(tree));
  const lines = Array.from(container.querySelectorAll("li"), (li) => li.textContent);
  console.log(`${label}: ${lines.join(", ")}`);
  await act(() => root.unmount());
}

const names = ["Mug", "Lamp"] as const;
await show("plain ", <Cart names={names} />);
await show("strict", <StrictMode><Cart names={names} /></StrictMode>);
await GlobalRegistrator.unregister();
