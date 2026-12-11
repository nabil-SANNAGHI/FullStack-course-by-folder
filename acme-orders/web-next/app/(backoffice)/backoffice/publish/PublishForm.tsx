"use client";

import { useActionState } from "react";
import { publishProductAction } from "../../../../src/shop/actions";
import { initialPublishState } from "../../../../src/shop/publishSchema";
import { SubmitButton } from "../../../../src/ui/SubmitButton";

export function PublishForm() {
  const [state, formAction] = useActionState(publishProductAction, initialPublishState);
  const values =
    state.status === "invalid" ? state.values : { sku: "", name: "", price: "" };
  const errors = state.status === "invalid" ? state.errors : {};
  return (
    <form action={formAction}>
      <input name="sku" defaultValue={values.sku} aria-label="SKU" />
      <p id="sku-error">{errors.sku?.[0]}</p>
      <input name="name" defaultValue={values.name} aria-label="Name" />
      <p id="name-error">{errors.name?.[0]}</p>
      <input name="price" defaultValue={values.price} aria-label="Price" />
      <p id="price-error">{errors.price?.[0]}</p>
      <SubmitButton label="Publish" pendingLabel="Publishing..." />
      <p id="status">{state.status === "refused" ? state.reason : ""}</p>
    </form>
  );
}
