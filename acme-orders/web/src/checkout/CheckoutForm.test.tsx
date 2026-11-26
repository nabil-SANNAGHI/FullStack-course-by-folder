// file: acme-orders/web/src/checkout/CheckoutForm.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { act } from "react";
import { describeField, descriptionOf, queryAllByRole } from "../../test/a11y.ts";
import { holdWrites, waitFor, withQuery } from "../../test/query.tsx";
import { render } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import { createFakeServer } from "../api/fake-server.ts";
import type { CartLine } from "../cart/CartLines.tsx";
import type { Tenant } from "../tenant/TenantContext.tsx";
import { CheckoutForm } from "./CheckoutForm.tsx";

const demo: Tenant = { id: "acme-demo", currency: "USD", locale: "en-US" };
const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const lines: CartLine[] = [
  { productId: "p-100", name: "Stoneware mug", quantity: 1, unitPrice: usd(1499) },
];

// Renders the form for acme-demo over a fake server whose POSTs wait for release().
async function renderCheckout() {
  const server = createFakeServer();
  const writes = holdWrites(server.fetch);
  const placed: string[] = [];
  const ui = withTenant(
    <CheckoutForm
      lines={lines}
      estimatedTotal={usd(1623)}
      onPlaced={() => placed.push("cleared")}
    />,
    demo,
  );
  const rendered = await render(withQuery(ui, { fetch: writes.fetch }));
  const { container } = rendered;
  const input = (name: string) => {
    const found = container.querySelector<HTMLInputElement>(`input[name=${name}]`);
    if (found === null) throw new Error(`no input ${name}`);
    return found;
  };
  const fill = (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) input(name).value = value;
  };
  const button = () => {
    const found = container.querySelector("button");
    if (found === null) throw new Error("no button");
    return found;
  };
  const text = (selector: string) =>
    Array.from(container.querySelectorAll(selector), (el) => el.textContent);
  const posts = () => server.requests.filter((line) => line.startsWith("POST"));
  // The error messages as assistive technology gets them: the fields' descriptions.
  const errors = () =>
    queryAllByRole(container, "textbox").map(descriptionOf).filter((d) => d !== "");
  return {
    ...rendered, server, writes, placed, input, fill, button, text, posts, errors,
  };
}

const ada = { customer: "Ada Lovelace", email: "ada@example.com", note: "" };

test("invalid input shows messages by its fields and keeps what was typed", async () => {
  const form = await renderCheckout();
  form.fill({ ...ada, customer: "A", email: "ada@" });
  await act(() => form.button().click());
  await waitFor(() => form.errors().length > 0);
  assert.deepEqual(form.errors(), [
    "Enter the customer's name (2 to 80 characters).",
    "Enter a valid e-mail address.",
  ]);
  assert.equal(form.input("customer").value, "A"); // reset, then refilled
  assert.equal(form.input("email").value, "ada@");
  assert.deepEqual(form.posts(), []); // the server never saw it
  await form.unmount();
});

test("a valid order shows optimistic and pending UI, then the server's id", async () => {
  const form = await renderCheckout();
  form.fill(ada);
  await act(() => form.button().click());
  await waitFor(() => form.writes.held() === 1); // the POST is on its way, held
  assert.deepEqual(form.text(".summary"), ["Placing order for Ada Lovelace..."]);
  assert.equal(form.button().textContent, "Placing...");
  assert.equal(form.button().disabled, true);
  await act(() => form.writes.release());
  await waitFor(() => form.text(".placed").length === 1);
  assert.deepEqual(form.text(".placed"), ["Order A-1004 placed."]);
  assert.deepEqual(form.text(".summary"), []); // the optimistic line is gone
  assert.deepEqual(form.placed, ["cleared"]);
  assert.equal(form.input("customer").value, ""); // a new order starts blank
  await form.unmount();
});

test("a failed order reverts the summary, shows why and keeps the cart", async () => {
  const form = await renderCheckout();
  form.fill(ada);
  form.server.failNext(1);
  await act(() => form.button().click());
  await waitFor(() => form.writes.held() === 1);
  await act(() => form.writes.release());
  await waitFor(() => form.text("[role=alert]").length === 1);
  assert.deepEqual(form.text("[role=alert]"), [
    "Could not place the order: service unavailable (simulated)",
  ]);
  assert.deepEqual(form.text(".summary"), []);
  assert.deepEqual(form.placed, []);
  assert.equal(form.input("customer").value, "Ada Lovelace");
  await form.unmount();
});

test("a double click in one task places one order", async () => {
  const form = await renderCheckout();
  form.fill(ada);
  await act(() => {
    form.button().click();
    form.button().click(); // before React re-renders: the button is still enabled
  });
  // Keeps releasing: a queued second call would send its POST here too.
  await waitFor(() => {
    form.writes.release();
    return form.text(".placed").length === 1;
  });
  assert.deepEqual(form.posts(), ["POST /api/tenants/acme-demo/orders"]);
  assert.deepEqual(form.placed, ["cleared"]);
  await form.unmount();
});

test("each field is named by its label; an error describes it and marks it", async () => {
  const form = await renderCheckout();
  const fields = () => queryAllByRole(form.container, "textbox").map(describeField);
  const named = ['textbox "Customer"', 'textbox "E-mail"', 'textbox "Note"'];
  assert.deepEqual(fields(), named); // no description, no invalid state yet
  form.fill({ ...ada, email: "ada@" });
  await act(() => form.button().click());
  await waitFor(() => form.errors().length > 0);
  assert.deepEqual(fields(), [
    'textbox "Customer"',
    'textbox "E-mail" invalid=true (Enter a valid e-mail address.)',
    'textbox "Note"',
  ]);
  await form.unmount();
});
