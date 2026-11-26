// file: acme-orders/web/src/ui/Button.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRef } from "react";
import { describe, getByRole } from "../../test/a11y.ts";
import { click, render } from "../../test/render.tsx";
import { Button } from "./Button.tsx";

test("a button named by its content, type button and secondary by default", async () => {
  const { container, unmount } = await render(<Button>Remove Mug</Button>);
  const button = getByRole(container, "button", { name: "Remove Mug" });
  assert.equal(button.getAttribute("type"), "button");
  assert.equal(button.className, "button secondary"); // names from the CSS module
  await unmount();
});

test("inside a form, only type submit submits it", async () => {
  let submits = 0;
  const { container, unmount } = await render(
    <form aria-label="Checkout" onSubmit={(event) => {
      event.preventDefault(); // happy-dom would otherwise try to navigate
      submits += 1;
    }}>
      <Button>Check stock</Button>
      <Button type="submit" variant="primary">Place order</Button>
    </form>,
  );
  await click(getByRole(container, "button", { name: "Check stock" }) as HTMLElement);
  assert.equal(submits, 0);
  await click(getByRole(container, "button", { name: "Place order" }) as HTMLElement);
  assert.equal(submits, 1);
  await unmount();
});

test("ref, disabled and className pass through to the <button>", async () => {
  const ref = createRef<HTMLButtonElement>();
  const { container, unmount } = await render(
    <Button ref={ref} variant="danger" disabled className="wide">Clear cart</Button>,
  );
  const button = getByRole(container, "button", { name: "Clear cart" });
  assert.equal(ref.current, button);
  assert.equal(describe(button), 'button "Clear cart" disabled');
  assert.equal(button.className, "button danger wide");
  await unmount();
});
