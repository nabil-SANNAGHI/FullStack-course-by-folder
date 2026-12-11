// file: examples/3.6/actions-app/app/validate/schema.ts
import * as z from "zod";

// One rule sheet (Section 1.12.8); FormData values are strings, so quantity is coerced.
export const lineSchema = z.object({
  sku: z.string().trim().min(3, "Enter a SKU of at least 3 characters."),
  quantity: z.coerce
    .number("Enter a number.")
    .int("Enter a whole number.")
    .min(1, "Order at least 1.")
    .max(10, "Order at most 10."),
});

export type Values = { sku: string; quantity: string };
export type FieldErrors = { sku?: string[]; quantity?: string[] };

// The validation result state: every shape the form can be in, told apart by `status`.
export type LineState =
  | { status: "idle" }
  | { status: "invalid"; values: Values; errors: FieldErrors }
  | { status: "added"; lines: number };

export const initialLineState: LineState = { status: "idle" };
