// file: examples/3.6/actions-app/app/validate/validate-actions.ts
"use server";

import * as z from "zod";
import { cart } from "../cart-store";
import { lineSchema, type LineState } from "./schema";

export async function addLine(
  previous: LineState,
  formData: FormData,
): Promise<LineState> {
  const values = {
    sku: String(formData.get("sku") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
  };
  const parsed = lineSchema.safeParse(values);
  if (!parsed.success) {
    console.log(`addLine: previous ${previous.status}, invalid`);
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { status: "invalid", values, errors };
  }
  cart.push(`${parsed.data.sku} x${parsed.data.quantity}`);
  console.log(`addLine: previous ${previous.status}, stored ${cart.at(-1)}`);
  return { status: "added", lines: cart.length };
}
