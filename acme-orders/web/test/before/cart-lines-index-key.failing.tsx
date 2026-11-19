// file: acme-orders/web/test/before/cart-lines-index-key.failing.tsx
// The lab's first test, run against the index-keyed first version of CartLines.
// The name has no ".test.", so npm test skips it; it fails on purpose when run.
import assert from "node:assert/strict";
import { test } from "node:test";
import { render } from "../render.tsx";
import { CartLines } from "./CartLinesIndexKey.tsx";
import type { CartLine } from "./CartLinesIndexKey.tsx";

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
    <CartLines lines={[mug, lamp, tea]} locale="en-US" />,
  );
  const lampNote = rowOf(container, "p-200").querySelector("input");
  if (lampNote === null) throw new Error("no note input");
  lampNote.value = "gift wrap"; // the packer types, as in a browser

  await rerender(<CartLines lines={[lamp, tea]} locale="en-US" />); // mug removed
  assert.equal(noteOf(container, "p-200"), "gift wrap");
  assert.equal(noteOf(container, "p-300"), "");
  await unmount();
});
