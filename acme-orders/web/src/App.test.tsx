// file: acme-orders/web/src/App.test.tsx
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { act } from "react";
import { waitFor, withQuery } from "../test/query.tsx";
import { click, render } from "../test/render.tsx";
import { App } from "./App.tsx";

beforeEach(() => localStorage.clear());

// Selects an option like a browser: set the value natively, then fire "change".
async function choose(select: HTMLSelectElement, value: string): Promise<void> {
  const proto = HTMLSelectElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  await act(() => {
    descriptor?.set?.call(select, value);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function button(container: HTMLElement, name: string): HTMLButtonElement {
  const buttons = [...container.querySelectorAll("button")];
  const found = buttons.find((candidate) => candidate.textContent === name);
  if (found === undefined) throw new Error(`no button "${name}"`);
  return found;
}

const fail = (message: string): never => {
  throw new Error(message);
};

const texts = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (el) => el.textContent);

test("switching the tenant switches prices, orders and the saved cart", async () => {
  // withQuery: the fake server with its demo data, no latency, a fresh cache.
  const { container, unmount } = await render(withQuery(<App />));
  const loaded = () => container.querySelector(".loading") === null;
  await waitFor(loaded);
  await click(button(container, "Add Stoneware mug to cart"));
  assert.deepEqual(texts(container, ".totals .total"), ["$16.23"]);
  assert.deepEqual(texts(container, ".cart-badge"), ["Cart (1)"]);
  const compact = () => container.querySelector<HTMLInputElement>(".view input");
  await act(() => compact()?.click()); // a device-wide preference

  // The header is inside the keyed provider now, so find the select again each time.
  const select = () => container.querySelector("select") ?? fail("no tenant select");
  await choose(select(), "acme-jp");
  await waitFor(loaded); // another tenant: other keys, so its own requests
  assert.deepEqual(texts(container, ".price"), ["￥2,200"]);
  assert.deepEqual(texts(container, ".cart p"), ["Your cart is empty."]);
  assert.deepEqual(texts(container, ".cart-badge"), ["Cart (0)"]);
  assert.deepEqual(texts(container, "td.total"), ["￥15,800", "￥214,500"]);
  assert.equal(compact()?.checked, true); // preferences are not per tenant

  await choose(select(), "acme-demo"); // the first tenant's cart is still saved
  assert.deepEqual(texts(container, ".totals .total"), ["$16.23"]);
  assert.deepEqual(texts(container, ".cart-badge"), ["Cart (1)"]);
  await unmount();
});
