// file: examples/3.6/actions-app/app/forms/form-actions.ts
"use server";

import { cart } from "../cart-store";

export async function add(formData: FormData): Promise<void> {
  cart.push(String(formData.get("sku")));
}

export async function removeLast(): Promise<void> {
  cart.pop();
}
