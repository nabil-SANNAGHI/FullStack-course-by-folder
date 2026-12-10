// file: examples/1.12/solutions/ex-isolated/index.mts
// Solution of Challenge 1 (Section 1.12.15): every export has a written type.
import * as z from "zod";

export interface Line {
  sku: string;
  quantity: number;
}

export const lineSchema: z.ZodType<Line> = z.object({
  sku: z.string(),
  quantity: z.int(),
});

export function subtotal(quantity: number, unitMinor: number): number {
  return quantity * unitMinor;
}

export function label(sku: string, quantity: number): string {
  return [sku, quantity].join(" x");
}

export const statuses: string[] = ["draft", "placed", "shipped"];

export const shout = (text: string): string => text.toUpperCase();
