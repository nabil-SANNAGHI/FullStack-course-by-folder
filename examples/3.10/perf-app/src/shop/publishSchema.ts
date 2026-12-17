import * as z from "zod";

// "4.50" becomes 450 with string arithmetic, so no floating point touches money.
export function toCents(price: string): number {
  const [whole = "0", fraction = ""] = price.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export const publishProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .regex(/^[a-z]{3,6}-\d{2}$/, "Use letters, a dash and two digits, like mug-03."),
  name: z.string().trim().min(2, "Name is too short.").max(40, "Name is too long."),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,4}(\.\d{1,2})?$/, "Enter a price like 4.50.")
    .transform(toCents)
    .refine((cents) => cents > 0, "Price must be above 0."),
});

export type PublishValues = { sku: string; name: string; price: string };
export type PublishErrors = { sku?: string[]; name?: string[]; price?: string[] };

// Success is a redirect (Section 3.6.9), so it never appears in the returned type.
export type PublishState =
  | { status: "idle" }
  | { status: "invalid"; values: PublishValues; errors: PublishErrors }
  | { status: "refused"; reason: string };

export const initialPublishState: PublishState = { status: "idle" };
