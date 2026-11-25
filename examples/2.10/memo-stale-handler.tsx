// file: examples/2.10/memo-stale-handler.tsx
import { cleanup } from "./dom.ts";
import { act, memo, useState } from "react";
import { createRoot } from "react-dom/client";

type Order = { id: string; customer: string };
type RowProps = { order: Order; onOpen: (id: string) => void };
const order: Order = { id: "A-0001", customer: "Mara Lind" };
const opened: string[] = [];

function Row({ order, onOpen }: RowProps) {
  return <li onClick={() => onOpen(order.id)}>{order.customer}</li>;
}
// BUG: "the row only displays the order", so the comparison ignores onOpen.
const BuggyRow = memo(Row, (prev, next) => prev.order === next.order);
const FixedRow = memo(Row);

function Orders({ Item }: { Item: typeof FixedRow }) {
  const [tenant, setTenant] = useState("acme-retail");
  // Closes over this render's tenant.
  const onOpen = (id: string) => opened.push(`${id} opened for ${tenant}`);
  return (
    <>
      <button onClick={() => setTenant("acme-bulk")}>switch</button>
      <h2>{tenant}</h2>
      <ul>
        <Item order={order} onOpen={onOpen} />
      </ul>
    </>
  );
}

for (const [name, Item] of [["buggy", BuggyRow], ["fixed", FixedRow]] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Orders Item={Item} />));
  await act(() => container.querySelector("button")?.click());
  opened.length = 0;
  await act(() => container.querySelector("li")?.click());
  const heading = container.querySelector("h2")?.textContent;
  console.log(`${name}: screen shows ${heading}, handler ran: ${opened.join()}`);
  await act(() => root.unmount());
}
await cleanup();
