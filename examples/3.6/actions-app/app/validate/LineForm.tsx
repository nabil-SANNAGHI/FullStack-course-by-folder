// file: examples/3.6/actions-app/app/validate/LineForm.tsx
"use client";

import { useActionState } from "react";
import { addLine } from "./validate-actions";
import { initialLineState } from "./schema";

export function LineForm() {
  const [state, formAction, isPending] = useActionState(addLine, initialLineState);
  const values = state.status === "invalid" ? state.values : { sku: "", quantity: "1" };
  const errors = state.status === "invalid" ? state.errors : {};
  return (
    <form action={formAction}>
      <input name="sku" defaultValue={values.sku} aria-label="SKU" />
      <p id="sku-error">{errors.sku?.[0]}</p>
      <input name="quantity" defaultValue={values.quantity} aria-label="Quantity" />
      <p id="quantity-error">{errors.quantity?.[0]}</p>
      <button type="submit" disabled={isPending}>Add line</button>
      <p id="status">{state.status === "added" ? `Added. Lines: ${state.lines}` : ""}</p>
    </form>
  );
}
