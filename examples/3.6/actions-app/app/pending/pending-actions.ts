// file: examples/3.6/actions-app/app/pending/pending-actions.ts
"use server";

import { cart } from "../cart-store";

export async function slowAdd(formData: FormData): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 1500)); // a slow database
  cart.push(String(formData.get("sku")));
  console.log(`slowAdd: stored ${cart.at(-1)}`);
}
