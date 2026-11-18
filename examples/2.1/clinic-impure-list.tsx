// file: examples/2.1/clinic-impure-list.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const names = ["Mug", "Lamp"] as const;
const sharedRows: ReactNode[] = []; // module-level: survives between renders

function OrderLinesBroken() {
  names.forEach((name) => sharedRows.push(<li key={sharedRows.length}>{name}</li>));
  return <ul>{sharedRows}</ul>;
}

function OrderLinesFixed() {
  const rows = names.map((name) => <li key={name}>{name}</li>); // new array per render
  return <ul>{rows}</ul>;
}

async function show(label: string, tree: ReactNode): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<StrictMode>{tree}</StrictMode>));
  console.log(`${label}: ${container.innerHTML}`);
  await act(() => root.unmount());
}

await show("broken", <OrderLinesBroken />);
await show("fixed ", <OrderLinesFixed />);
await GlobalRegistrator.unregister();
