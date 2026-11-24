// file: acme-orders/web/src/cart/Cart.test.tsx
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { act } from "react";
import { holdWrites, waitFor, withQuery } from "../../test/query.tsx";
import { click, render, type } from "../../test/render.tsx";
import { testTenant, withTenant } from "../../test/tenant.tsx";
import { createFakeServer } from "../api/fake-server.ts";
import type { FakeServer, TenantSeed } from "../api/fake-server.ts";
import type { Product } from "../catalog/ProductCard.tsx";
import { Cart } from "./Cart.tsx";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const products: readonly Product[] = [
  { id: "p-100", name: "Mug", description: "Blue", price: usd(1499) },
  { id: "p-200", name: "Lamp", description: "LED", price: usd(4900) },
  { id: "p-300", name: "Tin", description: "Tea tin", price: usd(1000) },
];

// Finds an element by its aria-label or else its text, the name a user sees or hears.
function byName<T extends HTMLElement>(root: HTMLElement, css: string, name: string) {
  const nameOf = (el: T) => el.getAttribute("aria-label") ?? el.textContent;
  const found = [...root.querySelectorAll<T>(css)].find((el) => nameOf(el) === name);
  if (found === undefined) throw new Error(`no ${css} named "${name}"`);
  return found;
}

const text = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (el) => el.textContent);

beforeEach(() => localStorage.clear()); // every test starts with no saved cart

// The catalog now comes from the API: tenants t-1 and t-2 both sell the products.
const seed: TenantSeed = { orderPrefix: "T", nextOrderNumber: 1, products, orders: [] };
const newServer = () => createFakeServer({ seed: { "t-1": seed, "t-2": seed } });

// The same UI under another tenant id: only the id differs from testTenant. It waits
// until the products are on screen, as a user would before clicking.
async function renderCart(tenantId: string, server: FakeServer = newServer()) {
  const ui = withTenant(<Cart taxRateBps={825} />, { ...testTenant, id: tenantId });
  const rendered = await render(withQuery(ui, { fetch: server.fetch }));
  await waitFor(() => rendered.container.querySelector(".loading") === null);
  return rendered;
}

test("adding a product twice gives one line with quantity 2", async () => {
  const { container, unmount } = await renderCart("t-1");
  const addMug = byName(container, "button", "Add Mug to cart");
  await click(addMug);
  await click(addMug);
  const quantity = byName<HTMLInputElement>(container, "input", "Quantity of Mug");
  assert.equal(quantity.value, "2");
  assert.deepEqual(text(container, ".line-total"), ["$29.98"]);
  await unmount();
});

test("typing a quantity updates the line and the derived totals", async () => {
  const { container, unmount } = await renderCart("t-1");
  await click(byName(container, "button", "Add Lamp to cart"));
  const quantity = byName<HTMLInputElement>(container, "input", "Quantity of Lamp");
  await type(quantity, "3");
  assert.deepEqual(text(container, ".totals dd"), ["$147.00", "$12.13", "$159.13"]);
  await type(quantity, "0"); // outside 1-99: the reducer keeps the state
  assert.equal(quantity.value, "3");
  await unmount();
});

test("a tie in the tax is rounded half to even on screen", async () => {
  const { container, unmount } = await renderCart("t-1");
  await click(byName(container, "button", "Add Tin to cart"));
  assert.deepEqual(text(container, ".totals dd"), ["$10.00", "$0.82", "$10.82"]);
  await unmount();
});

test("removing the last line empties the cart and hides the totals", async () => {
  const { container, unmount } = await renderCart("t-1");
  await click(byName(container, "button", "Add Mug to cart"));
  await click(byName(container, "button", "Remove Mug"));
  assert.deepEqual(text(container, ".cart p"), ["Your cart is empty."]);
  assert.equal(container.querySelector(".totals"), null);
  await unmount();
});

test("the saved cart comes back after a remount, for the same tenant only", async () => {
  const first = await renderCart("t-1");
  await click(byName(first.container, "button", "Add Mug to cart"));
  await click(byName(first.container, "button", "Add Mug to cart"));
  await first.unmount();
  const again = await renderCart("t-1");
  const quantity = byName<HTMLInputElement>(again.container, "input", "Quantity of Mug");
  assert.equal(quantity.value, "2");
  await again.unmount();
  const other = await renderCart("t-2");
  assert.deepEqual(text(other.container, ".cart p"), ["Your cart is empty."]);
  await other.unmount();
});

test("corrupt saved data gives an empty cart instead of a crash", async () => {
  localStorage.setItem("acme-orders:cart:t-1:v1", '{"lines":[{"productId":');
  const { container, unmount } = await renderCart("t-1");
  assert.deepEqual(text(container, ".cart p"), ["Your cart is empty."]);
  await unmount();
});

test("adding a product moves the focus to its quantity input", async () => {
  const { container, unmount } = await renderCart("t-1");
  await click(byName(container, "button", "Add Lamp to cart"));
  const quantity = byName<HTMLInputElement>(container, "input", "Quantity of Lamp");
  assert.equal(document.activeElement, quantity);
  await unmount();
});

test("placing an order clears the cart once the server agrees", async () => {
  const server = newServer();
  const writes = holdWrites(server.fetch);
  const { container, unmount } = await renderCart("t-1", { ...server, ...writes });
  await click(byName(container, "button", "Add Mug to cart"));
  const place = byName<HTMLButtonElement>(container, "button", "Place order");
  await click(place);
  assert.equal(place.disabled, true); // pending: a second click cannot place it twice
  assert.deepEqual(text(container, ".line-total"), ["$14.99"]); // not cleared yet
  await act(() => writes.release());
  await waitFor(() => text(container, ".cart p").length > 0);
  assert.deepEqual(text(container, ".cart p"), ["Your cart is empty."]);
  assert.deepEqual(server.requests.slice(-1), ["POST /api/tenants/t-1/orders"]);
  await unmount();
});

test("a failed order keeps the cart and shows the error", async () => {
  const server = newServer();
  const { container, unmount } = await renderCart("t-1", server);
  await click(byName(container, "button", "Add Mug to cart"));
  server.failNext(1);
  await click(byName(container, "button", "Place order"));
  await waitFor(() => container.querySelector("[role=alert]") !== null);
  assert.deepEqual(text(container, "[role=alert]"), [
    "Could not place the order: service unavailable (simulated)",
  ]);
  assert.deepEqual(text(container, ".line-total"), ["$14.99"]);
  await unmount();
});
