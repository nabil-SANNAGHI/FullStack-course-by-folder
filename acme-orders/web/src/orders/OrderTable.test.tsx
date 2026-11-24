// file: acme-orders/web/src/orders/OrderTable.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "react-dom/server";
import { click, render } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import { OrderTable } from "./OrderTable.tsx";
import type { Order } from "./OrderTable.tsx";

function order(id: string, customer: string, placedAt: string, cents: number): Order {
  const total = { amountMinor: cents, currency: "USD" };
  return { id, customer, placedAt, status: "paid", total };
}
const orders = [
  order("A-1", "Cobalt Gym", "2026-11-18", 4_000),
  order("A-2", "Alder Books", "2026-11-20", 999),
  order("A-3", "Bayside Cafe", "2026-11-19", 25_000),
];

// The parts arranged the way App arranges them.
const table = (list: readonly Order[]) =>
  withTenant(
    <OrderTable orders={list}>
      <table>
        <thead>
          <tr>
            <OrderTable.SortHeader column="placedAt">Placed</OrderTable.SortHeader>
            <OrderTable.SortHeader column="total">Total</OrderTable.SortHeader>
          </tr>
        </thead>
        <OrderTable.Rows />
      </table>
      <OrderTable.Empty>No orders yet.</OrderTable.Empty>
    </OrderTable>,
  );

const ids = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr"), (tr) => tr.firstChild?.textContent);

function header(container: HTMLElement, name: string): HTMLTableCellElement {
  const th = [...container.querySelectorAll("th")].find((el) => el.textContent === name);
  if (th === undefined) throw new Error(`no header "${name}"`);
  return th;
}

const sortButton = (th: HTMLTableCellElement) => {
  const button = th.querySelector("button");
  if (button === null) throw new Error("no sort button");
  return button;
};

test("rows start newest first, with totals in the tenant's currency", async () => {
  const { container, unmount } = await render(table(orders));
  assert.deepEqual(ids(container), ["A-2", "A-3", "A-1"]);
  const totals = Array.from(container.querySelectorAll(".total"), (td) => td.textContent);
  assert.deepEqual(totals, ["$9.99", "$250.00", "$40.00"]);
  assert.equal(header(container, "Placed").getAttribute("aria-sort"), "descending");
  await unmount();
});

test("a sort header sorts by its column and toggles the direction", async () => {
  const { container, unmount } = await render(table(orders));
  const total = header(container, "Total");
  await click(sortButton(total));
  assert.deepEqual(ids(container), ["A-2", "A-1", "A-3"]);
  assert.equal(total.getAttribute("aria-sort"), "ascending");
  assert.equal(header(container, "Placed").getAttribute("aria-sort"), "none");
  await click(sortButton(total));
  assert.deepEqual(ids(container), ["A-3", "A-1", "A-2"]);
  assert.equal(total.getAttribute("aria-sort"), "descending");
  await unmount();
});

test("a render prop replaces the default row", async () => {
  const { container, unmount } = await render(
    withTenant(
      <OrderTable orders={orders}>
        <table>
          <OrderTable.Rows>
            {(row) => <tr><td>{`${row.id} for ${row.customer}`}</td></tr>}
          </OrderTable.Rows>
        </table>
      </OrderTable>,
    ),
  );
  assert.deepEqual(ids(container), [
    "A-2 for Alder Books",
    "A-3 for Bayside Cafe",
    "A-1 for Cobalt Gym",
  ]);
  await unmount();
});

test("Empty shows its message only when there are no orders", async () => {
  const some = await render(table(orders));
  assert.equal(some.container.querySelector(".empty"), null);
  await some.unmount();
  const none = await render(table([]));
  assert.equal(none.container.querySelector(".empty")?.textContent, "No orders yet.");
  await none.unmount();
});

test("a part outside its OrderTable throws a clear error", () => {
  assert.throws(() => renderToString(withTenant(<OrderTable.Rows />)), {
    message: "<OrderTable.Rows> must be used inside <OrderTable>",
  });
});

test("an optimistic order shows as Saving... and is marked busy", async () => {
  const base = order("x", "Counter sale", "2026-11-23", 1_624); // newest, so row 1
  const saving: Order = { ...base, optimistic: true };
  const { container, unmount } = await render(table([...orders, saving]));
  const row = container.querySelector("tbody tr");
  assert.equal(row?.getAttribute("aria-busy"), "true");
  assert.equal(row?.firstChild?.textContent, "Saving...");
  assert.equal(container.querySelectorAll("tr[aria-busy]").length, 1);
  await unmount();
});
