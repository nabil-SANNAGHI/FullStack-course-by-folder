import * as z from "zod";

// One rule sheet (Section 1.12.8); FormData values are strings, so quantity is coerced.
export const addToCartSchema = z.object({
  sku: z.string().trim().min(3, "Choose a product."),
  quantity: z.coerce
    .number("Enter a number.")
    .int("Enter a whole number.")
    .min(1, "Order at least 1.")
    .max(10, "Order at most 10."),
});

export type Values = { sku: string; quantity: string };
export type FieldErrors = { sku?: string[]; quantity?: string[] };

// The typed result (Section 3.6.9): each outcome the form can show, told apart by
// `status`.
export type AddToCartState =
  | { status: "idle" }
  | { status: "invalid"; values: Values; errors: FieldErrors }
  | { status: "refused"; reason: string }
  | { status: "added"; sku: string; quantity: number };

export const initialAddToCartState: AddToCartState = { status: "idle" };
