// file: examples/2.5/solutions/ex-data-table.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "react-dom/server";
import { DataTable, type Column } from "./ex-data-table.tsx";

type Order = { id: string; cents: number; status: "paid" | "shipped" };
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const orders: Order[] = [{ id: "A-1", cents: 1250, status: "paid" }]; // typed variable

const columns: Column<Order>[] = [
  { key: "id", header: "Order" },
  { key: "cents", header: "Total", render: (cents) => usd.format(cents / 100) },
  { key: "status", header: "Status", render: (status) => status.toUpperCase() },
];

test("renders headers and cells, using render props where given", () => {
  const html = renderToString(
    <DataTable rows={orders} columns={columns} getKey={(order) => order.id} />,
  );
  assert.match(html, /<th>Total<\/th>/);
  assert.match(html, /<td>\$12\.50<\/td>/);
  assert.match(html, /<td>PAID<\/td>/);
});

// Compile-time checks: npm run typecheck:examples fails if either line type-checks.
// @ts-expect-error "customer" is not a key of Order
export const unknownKey: Column<Order> = { key: "customer", header: "Customer" };
export const wrongValue: Column<Order> = {
  key: "cents",
  header: "Total",
  // @ts-expect-error cents is a number, so it has no toUpperCase
  render: (cents) => cents.toUpperCase(),
};
