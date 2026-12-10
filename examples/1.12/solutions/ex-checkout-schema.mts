// file: examples/1.12/solutions/ex-checkout-schema.mts
// Solution of Independent 2 (Section 1.12.15). Silent: the test file prints nothing.
import * as z from "zod";

export const checkoutSchema = z.object({
  name: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  email: z.email(),
  note: z.string().optional(),
});

export type Checkout = z.infer<typeof checkoutSchema>;
export type FieldError = { field: string; message: string };

export function fieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

export function parseCheckout(
  input: unknown,
): { ok: true; value: Checkout } | { ok: false; errors: FieldError[] } {
  const parsed = checkoutSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data };
  return { ok: false, errors: fieldErrors(parsed.error) };
}
