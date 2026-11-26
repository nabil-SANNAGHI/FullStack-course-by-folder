// file: acme-orders/web/src/a11y.test.tsx
// Section 2.11.9: no aria-labelledby or aria-describedby may point at a missing id, in
// the states that render new references (an open dialog, a failed checkout).
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkIdRefs, getByRole } from "../test/a11y.ts";
import { waitFor, withQuery } from "../test/query.tsx";
import { click, render } from "../test/render.tsx";
import { App } from "./App.tsx";

test("every id reference in the app resolves", async () => {
  const { container, unmount } = await render(withQuery(<App />));
  const press = (name: string) =>
    click(getByRole(container, "button", { name }) as HTMLElement);
  await waitFor(() => container.querySelector(".loading") === null);
  assert.deepEqual(checkIdRefs(container), []);

  await press("Add Stoneware mug to cart");
  await press("Place order");
  await waitFor(() => container.querySelector("[aria-invalid]") !== null);
  assert.deepEqual(checkIdRefs(container), []); // hints and errors linked by Field

  await press("Clear cart");
  getByRole(container, "dialog", { name: "Clear the cart?" });
  assert.deepEqual(checkIdRefs(container), []); // the dialog's aria-labelledby
  await unmount();
});
