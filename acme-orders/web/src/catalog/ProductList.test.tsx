// file: acme-orders/web/src/catalog/ProductList.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { click, render } from "../../test/render.tsx";
import { waitFor, withQuery } from "../../test/query.tsx";
import { withTenant } from "../../test/tenant.tsx";
import { createFakeServer } from "../api/fake-server.ts";
import type { FakeServer } from "../api/fake-server.ts";
import type { Product } from "./ProductCard.tsx";
import { ProductList } from "./ProductList.tsx";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const products: readonly Product[] = [
  { id: "a", name: "Mug", description: "Blue", price: usd(1499) },
  { id: "b", name: "<b>Lamp</b>", description: "LED", price: usd(4900) },
];

// The products now come from the API: a fake server whose tenant t-1 sells them.
const serverSelling = (list: readonly Product[]) =>
  createFakeServer({
    seed: { "t-1": { orderPrefix: "T", nextOrderNumber: 1, products: list, orders: [] } },
  });

const renderList = (server: FakeServer) =>
  render(withQuery(withTenant(<ProductList />), { fetch: server.fetch }));

const loaded = (container: HTMLElement) => () =>
  container.querySelector(".loading") === null;

test("renders one card per product with a formatted price", async () => {
  const { container, unmount } = await renderList(serverSelling(products));
  await waitFor(loaded(container));
  const names = Array.from(container.querySelectorAll("h2"), (h) => h.textContent);
  const prices = Array.from(container.querySelectorAll(".price"), (p) => p.textContent);
  assert.deepEqual(names, ["Mug", "<b>Lamp</b>"]); // escaped text, not markup
  assert.deepEqual(prices, ["$14.99", "$49.00"]);
  assert.equal(container.querySelector("b"), null);
  await unmount();
});

test("shows a message instead of an empty list", async () => {
  const { container, unmount } = await renderList(serverSelling([]));
  await waitFor(loaded(container));
  assert.equal(container.innerHTML, '<p class="empty">No products yet.</p>');
  await unmount();
});

test("shows loading, then an error whose Retry loads the list", async () => {
  const server = serverSelling(products);
  server.failNext(1);
  const { container, unmount } = await renderList(server);
  assert.equal(container.textContent, "Loading products...");
  await waitFor(() => container.querySelector("[role=alert]") !== null);
  assert.equal(
    container.textContent,
    "Could not load products: service unavailable (simulated) Retry",
  );
  const retry = container.querySelector("button");
  if (retry === null) throw new Error("no Retry button");
  await click(retry);
  await waitFor(() => container.querySelectorAll(".price").length === 2);
  // Strict Mode's extra mount aborts the first request (Section 2.4.2), then a 503,
  // then the Retry. The aborted one never reached the failure check.
  assert.deepEqual(server.requests, [
    "GET /api/tenants/t-1/products",
    "GET /api/tenants/t-1/products",
    "GET /api/tenants/t-1/products",
  ]);
  await unmount();
});
