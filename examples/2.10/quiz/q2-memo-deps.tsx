// file: examples/2.10/quiz/q2-memo-deps.tsx
import { cleanup } from "../dom.ts";
import { act, useMemo } from "react";
import { createRoot } from "react-dom/client";

type Filter = { status: string };
const orders = [
  { customer: "Mara Lind", status: "paid" },
  { customer: "Mei Chen", status: "open" },
  { customer: "Marco Rossi", status: "paid" },
];
let calculations = 0; // demo only: run uncompiled

function Results({ query, filter }: { query: string; filter: Filter }) {
  const rows = useMemo(() => {
    calculations++;
    const matches = (o: (typeof orders)[number]) => o.customer.startsWith(query);
    return orders.filter((o) => matches(o) && o.status === filter.status);
  }, [query, filter]);
  return <p>{rows.length}</p>;
}

const paid: Filter = { status: "paid" };
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const steps: [string, string, Filter][] = [
  ["mount", "Ma", paid],
  ["a", "Ma", paid],
  ["b", "Ma", { status: "paid" }],
  ["c", "Mei", paid],
];
for (const [name, query, filter] of steps) {
  await act(() => root.render(<Results query={query} filter={filter} />));
  console.log(`${name}: calculations ${calculations}, shown ${container.textContent}`);
}
await act(() => root.unmount());
await cleanup();
