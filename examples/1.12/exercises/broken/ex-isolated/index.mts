// file: examples/1.12/exercises/broken/ex-isolated/index.mts
// Starter for Challenge 1 (Section 1.12.11): five exports that isolatedDeclarations
// refuses.
import * as z from "zod";

export const lineSchema = z.object({ sku: z.string(), quantity: z.int() });

export function subtotal(quantity: number, unitMinor: number) {
  return quantity * unitMinor;
}

export function label(sku: string, quantity: number) {
  return [sku, quantity].join(" x");
}

export const statuses = ["draft", "placed", "shipped"];

export const shout = (text: string) => text.toUpperCase();
