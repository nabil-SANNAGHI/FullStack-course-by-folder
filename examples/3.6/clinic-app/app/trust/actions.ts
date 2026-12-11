// file: examples/3.6/clinic-app/app/trust/actions.ts
"use server";
import { PRICES, store } from "../store";

// Trusts the browser: the price is a hidden field of the form.
export async function buyTrusting(formData: FormData): Promise<void> {
  store.charges.push(Number(formData.get("priceCents")));
}

// Trusts only the SKU, which is a key, and looks the price up on the server.
export async function buyChecked(formData: FormData): Promise<void> {
  const price = PRICES[String(formData.get("sku"))];
  if (price === undefined) throw new Error("Unknown SKU");
  store.charges.push(price);
}
