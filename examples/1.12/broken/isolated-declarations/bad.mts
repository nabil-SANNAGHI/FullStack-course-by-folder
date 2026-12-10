// file: examples/1.12/broken/isolated-declarations/bad.mts
import * as z from "zod";

export const lineSchema = z.object({ sku: z.string(), qty: z.int() });

export function total(qty: number, cents: number) {
  return qty * cents;
}

export const skus = ["TEE", "MUG"];
