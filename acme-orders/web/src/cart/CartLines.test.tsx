// file: acme-orders/web/src/cart/CartLines.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { render } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import { usePreferences } from "../store/preferencesStore.ts";
import { CartLines } from "./CartLines.tsx";
import type { CartLine } from "./CartLines.tsx";

function line(productId: string, name: string, quantity: number, cents: number) {
  const unitPrice = { amountMinor: cents, currency: "USD" };
  return { productId, name, quantity, unitPrice } satisfies CartLine;
}
const mug = line("p-100", "Mug", 2, 1499);
const lamp = line("p-200", "Lamp", 1, 4900);
const tea = line("p-300", "Tea", 3, 650);

function rowOf(container: HTMLElement, productId: string): HTMLLIElement {
  const selector = `li[data-product-id="${productId}"]`;
  const row = container.querySelector<HTMLLIElement>(selector);
  if (row === null) throw new Error(`no row for ${productId}`);
  return row;
}

function noteOf(container: HTMLElement, productId: string): string | undefined {
  return rowOf(container, productId).querySelector("input")?.value;
}

test("a typed note stays with its product when a line above is removed", async () => {
  const { container, rerender, unmount } = await render(
    withTenant(<CartLines lines={[mug, lamp, tea]} />),
  );
  const lampNote = rowOf(container, "p-200").querySelector("input");
  if (lampNote === null) throw new Error("no note input");
  lampNote.value = "gift wrap"; // the packer types, as in a browser

  await rerender(withTenant(<CartLines lines={[lamp, tea]} />)); // mug removed
  assert.equal(noteOf(container, "p-200"), "gift wrap");
  assert.equal(noteOf(container, "p-300"), "");
  await unmount();
});

test("reordering moves the existing rows instead of recreating them", async () => {
  const { container, rerender, unmount } = await render(
    withTenant(<CartLines lines={[mug, lamp, tea]} />),
  );
  const before = [...container.querySelectorAll("li")];
  await rerender(withTenant(<CartLines lines={[tea, lamp, mug]} />));
  const after = [...container.querySelectorAll("li")];
  const reversed = before.toReversed();
  after.forEach((li, i) => assert.equal(li, reversed[i])); // same node objects, moved
  const totals = after.map((li) => li.querySelector(".line-total")?.textContent);
  assert.deepEqual(totals, ["$19.50", "$49.00", "$29.98"]);
  await unmount();
});

test("shows a message instead of an empty list", async () => {
  const { container, unmount } = await render(withTenant(<CartLines lines={[]} />));
  assert.equal(container.innerHTML, '<p class="empty">Your cart is empty.</p>');
  await unmount();
});

test("compact lines leave out the unit price", async () => {
  usePreferences.setState({ compactLines: true }); // the global preferences store
  const { container, unmount } = await render(withTenant(<CartLines lines={[mug]} />));
  assert.deepEqual(
    Array.from(container.querySelectorAll("li > span"), (el) => el.className),
    ["name", "quantity", "line-total"],
  );
  await unmount();
  usePreferences.setState(usePreferences.getInitialState(), true);
});
