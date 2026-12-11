// file: examples/3.6/broken/no-previous-actions.ts
"use server";

import type { LineState } from "../actions-app/app/validate/schema";

// Mistake: with useActionState the first argument is the previous state.
export async function addLineBroken(formData: FormData): Promise<LineState> {
  const sku = String(formData.get("sku"));
  return { status: "invalid", values: { sku, quantity: "1" }, errors: {} };
}
