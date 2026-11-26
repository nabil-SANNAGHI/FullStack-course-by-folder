// file: acme-orders/web/src/cart/Cart.test.tsx
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { act } from "react";
import { describe, getByRole, queryAllByRole } from "../../test/a11y.ts";
import { holdWrites, waitFor, withQuery } from "../../test/query.tsx";
import { click, render, type } from "../../test/render.tsx";
import { testTenant, withTenant } from "../../test/tenant.tsx";
import { createFakeServer } from "../api/fake-server.ts";
import type { FakeServer, TenantSeed } from "../api/fake-server.ts";
import type { Product } from "../catalog/ProductCard.tsx";
import { CartStoreProvider } from "../store/CartStoreProvider.tsx";
import { usePreferences } from "../store/preferencesStore.ts";
import { Cart } from "./Cart.tsx";
import type { CartLine } from "./CartLines.tsx";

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

// Every test starts with no saved cart. The tax tests below need the breakdown on, so
// the global preferences store starts there (the View toggles are tested at the end).
beforeEach(() => {
  usePreferences.setState({ compactLines: false, showTaxBreakdown: true });
  localStorage.clear();
});

// The catalog now comes from the API: tenants t-1 and t-2 both sell the products.
const seed: TenantSeed = { orderPrefix: "T", nextOrderNumber: 1, products, orders: [] };
const newServer = () => createFakeServer({ seed: { "t-1": seed, "t-2": seed } });

// The same UI under another tenant id: only the id differs from testTenant. Cart
// reads that tenant's store, as in App. It waits until the products are on screen,
// as a user would before clicking.
async function renderCart(tenantId: string, server: FakeServer = newServer()) {
  const cart = (
    <CartStoreProvider tenantId={tenantId}>
      <Cart taxRateBps={825} />
    </CartStoreProvider>
  );
  const ui = withTenant(cart, { ...testTenant, id: tenantId });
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
  const saved = JSON.parse(localStorage.getItem("acme-orders:cart:t-1:v2") ?? "null");
  assert.deepEqual(saved.state.lines.map(({ quantity }: CartLine) => quantity), [2]);
  assert.equal(localStorage.getItem("acme-orders:cart:t-2:v2"), null);
  const other = await renderCart("t-2");
  assert.deepEqual(text(other.container, ".cart p"), ["Your cart is empty."]);
  await other.unmount();
});

test("corrupt saved data gives an empty cart instead of a crash", async () => {
  localStorage.setItem("acme-orders:cart:t-1:v2", '{"state":{"lines":[{"productId":');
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

// Placing and failing are tested in CheckoutForm.test.tsx; here, only the wiring.
test("a placed order clears the cart and its message stays", async () => {
  const server = newServer();
  const writes = holdWrites(server.fetch);
  const { container, unmount } = await renderCart("t-1", { ...server, ...writes });
  await click(byName(container, "button", "Add Mug to cart"));
  const typed = { customer: "Ada Lovelace", email: "ada@example.com" };
  for (const [name, value] of Object.entries(typed)) {
    const input = container.querySelector<HTMLInputElement>(`input[name=${name}]`);
    if (input === null) throw new Error(`no input ${name}`);
    input.value = value;
  }
  await click(byName(container, "button", "Place order"));
  await waitFor(() => writes.held() === 1);
  assert.deepEqual(text(container, ".line-total"), ["$14.99"]); // not cleared yet
  await act(() => writes.release());
  await waitFor(() => text(container, ".placed").length > 0);
  assert.deepEqual(text(container, ".cart p"), [
    "Your cart is empty.",
    "Order T-1 placed.",
  ]);
  assert.deepEqual(server.requests.slice(-1), ["POST /api/tenants/t-1/orders"]);
  await unmount();
});

test("the View toggles hide the unit prices and the tax rows", async () => {
  const { container, unmount } = await renderCart("t-1");
  await click(byName(container, "button", "Add Tin to cart"));
  assert.deepEqual(text(container, ".unit-price"), ["$10.00"]);
  await click(byName(container, "label", "Compact lines"));
  await click(byName(container, "label", "Show tax breakdown"));
  assert.deepEqual(text(container, ".unit-price"), []);
  assert.deepEqual(text(container, ".totals dd"), ["$10.82"]); // the total stays
  await unmount();
});

test("a heading names the cart region; add buttons name their product", async () => {
  const { container, unmount } = await renderCart("t-1");
  const region = getByRole(container, "region", { name: "Cart" });
  assert.equal(describe(region), 'region "Cart"');
  const adds = queryAllByRole(container, "button", { name: /^Add .* to cart$/ });
  assert.deepEqual(adds.map(describe), [
    'button "Add Mug to cart"',
    'button "Add Lamp to cart"',
    'button "Add Tin to cart"',
  ]);
  await unmount();
});

test("Clear cart asks first; confirming clears and focuses the heading", async () => {
  const { container, unmount } = await renderCart("t-1");
  const press = async (name: string, root: Element = container) => {
    const button = getByRole(root, "button", { name }) as HTMLElement;
    button.focus(); // a keyboard user is on the button
    await click(button);
  };
  await press("Add Mug to cart");
  await press("Clear cart");
  const dialog = getByRole(container, "dialog", { name: "Clear the cart?" });
  assert.equal(describe(document.activeElement!), 'button "Keep items"');
  await press("Keep items", dialog); // the least destructive action: nothing changes
  assert.deepEqual(text(container, ".line-total"), ["$14.99"]);
  assert.equal(describe(document.activeElement!), 'button "Clear cart"'); // back
  await press("Clear cart");
  await press("Yes, clear cart", dialog);
  assert.deepEqual(text(container, ".cart p"), ["Your cart is empty."]);
  assert.equal(queryAllByRole(container, "dialog").length, 0);
  // The opener left with the lines, so the cart's heading has the focus.
  assert.equal(describe(document.activeElement!), 'heading "Cart"');
  await unmount();
});
