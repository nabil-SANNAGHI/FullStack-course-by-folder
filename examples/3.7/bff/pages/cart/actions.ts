// file: examples/3.7/bff/pages/cart/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { addLine } from "@/src/store";

export async function addOne(): Promise<void> {
  addLine("acme", "ana", 1);
  revalidatePath("/cart");
}
