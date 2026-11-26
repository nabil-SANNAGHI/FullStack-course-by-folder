// file: acme-orders/web/src/ui/Field.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { describeField, getByRole, queryAllByRole } from "../../test/a11y.ts";
import { render } from "../../test/render.tsx";
import { Field } from "./Field.tsx";

const email = (error?: string) => (
  <Field label="E-mail" hint="We send the receipt here." error={error}>
    {(control) => <input {...control} name="email" />}
  </Field>
);

test("the label names the textbox; the hint describes it", async () => {
  const { container, unmount } = await render(email());
  const input = getByRole(container, "textbox", { name: "E-mail" });
  assert.equal(describeField(input), 'textbox "E-mail" (We send the receipt here.)');
  await unmount();
});

test("an error joins the description, after the hint, and marks it invalid", async () => {
  const { container, rerender, unmount } = await render(email());
  await rerender(email("Enter a valid e-mail address."));
  const input = getByRole(container, "textbox", { name: "E-mail" });
  assert.equal(
    describeField(input),
    'textbox "E-mail" invalid=true (We send the receipt here. Enter a valid e-mail ' +
      "address.)",
  );
  await rerender(email()); // fixed: the error and aria-invalid go away
  assert.equal(input.getAttribute("aria-invalid"), null);
  await unmount();
});

test("two Fields on one page get their own ids", async () => {
  const { container, unmount } = await render(
    <form aria-label="Checkout">
      <Field label="Customer" error="Enter the customer's name.">
        {(control) => <input {...control} name="customer" />}
      </Field>
      <Field label="Note">{(control) => <input {...control} name="note" />}</Field>
    </form>,
  );
  // If both used one id, the second label and description would point at the first.
  assert.deepEqual(queryAllByRole(container, "textbox").map(describeField), [
    `textbox "Customer" invalid=true (Enter the customer's name.)`,
    'textbox "Note"',
  ]);
  await unmount();
});
