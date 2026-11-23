// file: acme-orders/web/src/catalog/ProductList.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { render } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import type { Product } from "./ProductCard.tsx";
import { ProductList } from "./ProductList.tsx";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const products: readonly Product[] = [
  { id: "a", name: "Mug", description: "Blue", price: usd(1499) },
  { id: "b", name: "<b>Lamp</b>", description: "LED", price: usd(4900) },
];

test("renders one card per product with a formatted price", async () => {
  const { container, unmount } = await render(
    withTenant(<ProductList products={products} />),
  );
  const names = Array.from(container.querySelectorAll("h2"), (h) => h.textContent);
  const prices = Array.from(container.querySelectorAll(".price"), (p) => p.textContent);
  assert.deepEqual(names, ["Mug", "<b>Lamp</b>"]); // escaped text, not markup
  assert.deepEqual(prices, ["$14.99", "$49.00"]);
  assert.equal(container.querySelector("b"), null);
  await unmount();
});

test("shows a message instead of an empty list", async () => {
  const { container, unmount } = await render(
    withTenant(<ProductList products={[]} />),
  );
  assert.equal(container.innerHTML, '<p class="empty">No products yet.</p>');
  await unmount();
});
