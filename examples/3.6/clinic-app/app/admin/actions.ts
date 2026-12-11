// file: examples/3.6/clinic-app/app/admin/actions.ts
"use server";
import { store } from "../store";
import { isStaff } from "./session";

export async function removeUnchecked(formData: FormData): Promise<void> {
  store.products = store.products.filter((sku) => sku !== formData.get("sku"));
}

export async function removeChecked(formData: FormData): Promise<void> {
  if (!(await isStaff())) throw new Error("Unauthorized");
  store.products = store.products.filter((sku) => sku !== formData.get("sku"));
}
