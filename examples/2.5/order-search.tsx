// file: examples/2.5/order-search.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Order = { id: string; customer: string };
const orders: Order[] = [
  { id: "A-1", customer: "Ito" },
  { id: "A-2", customer: "Silva" },
  { id: "A-3", customer: "Itzel" },
];

// OrderSearch owns the query and the matching; children is a function that
// receives the matches and returns what to show.
type OrderSearchProps = { orders: Order[]; children: (matches: Order[]) => ReactNode };

function OrderSearch({ orders, children }: OrderSearchProps) {
  const [query, setQuery] = useState("");
  const matches = orders.filter((order) =>
    order.customer.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <input value={query} onChange={(event) => setQuery(event.target.value)} />
      {children(matches)}
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() =>
  root.render( // no <StrictMode>
    <OrderSearch orders={orders}>
      {(matches) => <p>{matches.map((order) => order.id).join(", ") || "none"}</p>}
    </OrderSearch>,
  ),
);
console.log("query '':  ", container.querySelector("p")?.textContent);
const input = container.querySelector("input");
if (input) await act(() => type(input, "it"));
console.log("query 'it':", container.querySelector("p")?.textContent);
await act(() => root.unmount());
await cleanup();
