// file: examples/1.12/broken/isolated-declarations/good.mts
import * as z from "zod";

export interface Line {
  sku: string;
  qty: number;
}

export const lineSchema: z.ZodType<Line> = z.object({
  sku: z.string(),
  qty: z.int(),
});

export function total(qty: number, cents: number): number {
  return qty * cents;
}

export const skus: string[] = ["TEE", "MUG"];
