// file: acme-orders/web/src/api/queries.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { act } from "react";
import { createTestQueryClient, holdWrites } from "../../test/query.tsx";
import { waitFor, withQuery } from "../../test/query.tsx";
import { click, render } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import { RecentOrders } from "../orders/RecentOrders.tsx";
import type { Tenant } from "../tenant/TenantContext.tsx";
import { createFakeServer } from "./fake-server.ts";
import { queryKeys, useProducts, usePlaceOrder } from "./queries.ts";

const demo: Tenant = { id: "acme-demo", currency: "USD", locale: "en-US" };
const jp: Tenant = { id: "acme-jp", currency: "JPY", locale: "ja-JP" };

function ProductNames() {
  const { data } = useProducts();
  return <p className="names">{data?.map((product) => product.name).join(", ")}</p>;
}

// One mug, with the cart's estimate of its total: $14.99 + $1.24 tax.
function PlaceMug() {
  const placeOrder = usePlaceOrder();
  const lines = [{ productId: "p-100", quantity: 1 }];
  const estimatedTotal = { amountMinor: 1623, currency: "USD" };
  return (
    <>
      <button type="button" onClick={() => placeOrder.mutate({ lines, estimatedTotal })}>
        Place
      </button>
      {placeOrder.isError && <p role="alert">{placeOrder.error.message}</p>}
    </>
  );
}

// The orders table and a button that places one mug, for the acme-demo tenant.
const ordersPage = withTenant(<><RecentOrders /><PlaceMug /></>, demo);

const texts = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (element) => element.textContent);
const firstCells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr"), (tr) => tr.firstChild?.textContent);

function placeButton(container: HTMLElement): HTMLButtonElement {
  const found = [...container.querySelectorAll("button")].find(
    (button) => button.textContent === "Place",
  );
  if (found === undefined) throw new Error("no Place button");
  return found;
}

test("each tenant's products load under its own key", async () => {
  const client = createTestQueryClient();
  const { container, unmount } = await render(
    withQuery(
      <>
        {withTenant(<ProductNames />, demo)}
        {withTenant(<ProductNames />, jp)}
      </>,
      { client },
    ),
  );
  await waitFor(() => !texts(container, ".names").includes(""));
  assert.deepEqual(texts(container, ".names"), ["Stoneware mug, Desk lamp", "Tea bowl"]);
  const keys = client.getQueryCache().findAll().map((query) => query.queryKey);
  assert.deepEqual(keys, [queryKeys.products(demo.id), queryKeys.products(jp.id)]);
  await unmount();
});

test("three readers of one key make the same requests as one reader", async () => {
  const requestsFor = async (readers: number) => {
    const server = createFakeServer();
    const names = Array.from({ length: readers }, (_, i) => <ProductNames key={i} />);
    const ui = withTenant(names, demo);
    const { container, unmount } = await render(withQuery(ui, { fetch: server.fetch }));
    await waitFor(() => !texts(container, ".names").includes(""));
    await unmount();
    return server.requests;
  };
  const one = await requestsFor(1);
  // Two entries, not one: Strict Mode's extra mount aborts the first (Section 2.4.2).
  assert.equal(one.length, 2);
  assert.deepEqual(await requestsFor(3), one);
});

test("a placed order shows as Saving..., then as the server's order", async () => {
  const server = createFakeServer({ today: () => "2026-11-23" });
  const writes = holdWrites(server.fetch);
  const { container, unmount } = await render(
    withQuery(ordersPage, { fetch: writes.fetch }),
  );
  await waitFor(() => firstCells(container).length === 3);
  await click(placeButton(container));
  await waitFor(() => container.querySelector("tr[aria-busy]") !== null);
  const saving = texts(container, "tr[aria-busy] td"); // its date is today's, so skip it
  assert.deepEqual([saving[0], saving[1], saving[3], saving[4]], [
    "Saving...",
    "Counter sale",
    "pending",
    "$16.23",
  ]);
  assert.equal(firstCells(container).length, 4);
  await act(() => writes.release());
  await waitFor(() => container.querySelector("tr[aria-busy]") === null);
  assert.deepEqual(firstCells(container), ["A-1004", "A-1002", "A-1003", "A-1001"]);
  // The write, then the refetch that invalidation started.
  assert.deepEqual(server.requests.slice(-2), [
    "POST /api/tenants/acme-demo/orders",
    "GET /api/tenants/acme-demo/orders",
  ]);
  await unmount();
});

test("a failed order rolls the Saving... row back and exposes the error", async () => {
  const server = createFakeServer();
  const { container, unmount } = await render(
    withQuery(ordersPage, { fetch: server.fetch }),
  );
  await waitFor(() => firstCells(container).length === 3);
  server.failNext(1);
  await click(placeButton(container));
  await waitFor(() => container.querySelector("[role=alert]") !== null);
  assert.deepEqual(texts(container, "[role=alert]"), ["service unavailable (simulated)"]);
  assert.deepEqual(firstCells(container), ["A-1002", "A-1003", "A-1001"]);
  await unmount();
});
