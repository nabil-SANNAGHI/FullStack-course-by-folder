// file: examples/3.7/get-caching/admin/actions.ts
"use server";

import { updateTag } from "next/cache";
import { addProduct } from "@/src/store";

export async function publish(): Promise<void> {
  addProduct({ sku: "mug-03", name: "Enamel mug", priceCents: 900 });
  updateTag("products");
}
