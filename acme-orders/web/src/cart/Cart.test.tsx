// file: acme-orders/web/src/cart/Cart.test.tsx
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { click, render, type } from "../../test/render.tsx";
import { testTenant, withTenant } from "../../test/tenant.tsx";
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

test("adding a product twice gives one line with quantity 2", async () => {
  const { container, unmount } = await render(
    withTenant(<Cart products={products} taxRateBps={825} />),
  );
  const addMug = byName(container, "button", "Add Mug to cart");
  await click(addMug);
  await click(addMug);
  const quantity = byName<HTMLInputElement>(container, "input", "Quantity of Mug");
  assert.equal(quantity.value, "2");
  assert.deepEqual(text(container, ".line-total"), ["$29.98"]);
  await unmount();
});

test("typing a quantity updates the line and the derived totals", async () => {
  const { container, unmount } = await render(
    withTenant(<Cart products={products} taxRateBps={825} />),
  );
  await click(byName(container, "button", "Add Lamp to cart"));
  const quantity = byName<HTMLInputElement>(container, "input", "Quantity of Lamp");
  await type(quantity, "3");
  assert.deepEqual(text(container, ".totals dd"), ["$147.00", "$12.13", "$159.13"]);
  await type(quantity, "0"); // outside 1-99: the reducer keeps the state
  assert.equal(quantity.value, "3");
  await unmount();
});

test("a tie in the tax is rounded half to even on screen", async () => {
  const { container, unmount } = await render(
    withTenant(<Cart products={products} taxRateBps={825} />),
  );
  await click(byName(container, "button", "Add Tin to cart"));
  assert.deepEqual(text(container, ".totals dd"), ["$10.00", "$0.82", "$10.82"]);
  await unmount();
});

test("removing the last line empties the cart and hides the totals", async () => {
  const { container, unmount } = await render(
    withTenant(<Cart products={products} taxRateBps={825} />),
  );
  await click(byName(container, "button", "Add Mug to cart"));
  await click(byName(container, "button", "Remove Mug"));
  assert.deepEqual(text(container, ".cart p"), ["Your cart is empty."]);
  assert.equal(container.querySelector(".totals"), null);
  await unmount();
});

// The same UI under another tenant id: only the id differs from testTenant.
const renderCart = (tenantId: string) =>
  render(withTenant(<Cart products={products} taxRateBps={825} />, {
    ...testTenant,
    id: tenantId,
  }));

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
