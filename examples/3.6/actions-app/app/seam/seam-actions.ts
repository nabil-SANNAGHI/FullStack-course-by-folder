// file: examples/3.6/actions-app/app/seam/seam-actions.ts
"use server";

import { cart } from "../cart-store";

export async function reserve(formData: FormData): Promise<void> {
  const sku = String(formData.get("sku"));
  const internalMargin = "MARGIN-FLOOR-31-PERCENT";
  cart.push(sku);
  console.log(`reserve ran on the server: ${sku}, ${internalMargin}`);
}
