// file: examples/2.4/clinic-infinite-loop.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const saved = ["A-1", "B-2"];
const loadOrders = () => [...saved]; // a new array on every call
let renders = 0; // demo only
let warnings = 0; // demo only
const consoleError = console.error;
console.error = (message: string) => {
  if (warnings === 0) consoleError(message); // print the first warning only
  warnings += 1;
};

// Broken: no dependency array, so the effect runs after every render.
function OrdersBroken() {
  renders += 1;
  const [orders, setOrders] = useState<string[]>([]);
  useEffect(() => {
    if (renders < 1000) setOrders(loadOrders()); // demo-only brake at 1,000 renders
  });
  return <p>{orders.join(",")}</p>;
}

// Fixed: `[]` runs the effect once, after the first commit.
function Orders() {
  renders += 1;
  const [orders, setOrders] = useState<string[]>([]);
  useEffect(() => {
    setOrders(loadOrders());
  }, []);
  return <p>{orders.join(",")}</p>;
}

for (const List of [OrdersBroken, Orders]) {
  renders = 0;
  warnings = 0;
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<List />)); // no <StrictMode>
  console.log(`${List.name}: "${container.textContent}", renders ${renders}, `
    + `warnings ${warnings}`);
  await act(() => root.unmount());
}
await cleanup();
