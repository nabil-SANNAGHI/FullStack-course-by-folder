// file: examples/3.6/actions-app/app/actions.ts
"use server";

import { cart } from "./cart-store";

export async function addToCart(formData: FormData): Promise<void> {
  const sku = String(formData.get("sku"));
  cart.push(sku);
  console.log(`addToCart ran on the server: ${sku}`);
}
