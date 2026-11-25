// file: examples/2.10/memo-for-correctness.tsx
// A Refresh button that only worked because an object was new on every render.
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const fetches: string[] = []; // stands in for network requests

function fetchOrders(query: { tenant: string; status: string }): void {
  fetches.push(`${query.tenant}/${query.status}`);
}

// Broken: `query` is a new object each render, so the effect re-ran after every
// render, and Refresh (which only re-renders) appeared to reload the orders.
function OrdersBroken({ tenant }: { tenant: string }) {
  const [refreshes, setRefreshes] = useState(0);
  const query = { tenant, status: "open" };
  useEffect(() => fetchOrders(query), [query]);
  return <button onClick={() => setRefreshes(refreshes + 1)}>Refresh {refreshes}</button>;
}

// Diagnosis: the same component, opted out. If the bug disappears, the code relied on
// memoization (or its absence) for correctness.
function OrdersOptedOut({ tenant }: { tenant: string }) {
  "use no memo"; // TODO(ACME-231): remove after the fix below ships
  const [refreshes, setRefreshes] = useState(0);
  const query = { tenant, status: "open" };
  useEffect(() => fetchOrders(query), [query]);
  return <button onClick={() => setRefreshes(refreshes + 1)}>Refresh {refreshes}</button>;
}

// Fixed: the click is the reason to reload, so the click handler does it (Section
// 2.4.2), and the effect depends on primitive values only.
function OrdersFixed({ tenant }: { tenant: string }) {
  const [refreshes, setRefreshes] = useState(0);
  useEffect(() => fetchOrders({ tenant, status: "open" }), [tenant]);
  const refresh = () => {
    fetchOrders({ tenant, status: "open" });
    setRefreshes(refreshes + 1);
  };
  return <button onClick={refresh}>Refresh {refreshes}</button>;
}

const variants = [
  ["broken", OrdersBroken],
  ["opted out", OrdersOptedOut],
  ["fixed", OrdersFixed],
] as const;
for (const [name, Orders] of variants) {
  fetches.length = 0;
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Orders tenant="acme-retail" />));
  for (let i = 0; i < 2; i++) await act(() => container.querySelector("button")?.click());
  console.log(`${name.padEnd(9)}: mount + 2 refreshes -> ${fetches.length} fetches`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
