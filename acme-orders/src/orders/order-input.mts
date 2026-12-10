// file: acme-orders/src/orders/order-input.mts
// The trust boundary of the supplier feed (Section 1.12.7): what the wire sends is
// `unknown` until a Zod schema (Section 1.12.8) has checked it. The types below are
// derived from the schemas, so the check and the type cannot drift apart. The rules
// check shape, not meaning: a well-formed unit price can still be the wrong price.
import * as z from "zod";
import { ValidationError } from "#lib/errors.mts";
import { err, ok } from "#lib/result.mts";
import type { Result } from "#lib/result.mts";

// Ids stay loose (Section 1.10.9): non-empty text. Money is decimal text, checked by
// a pattern, because z.coerce.number() would turn "" into 0 (Section 1.12.8).
export const supplierLineSchema = z.object({
  sku: z.string().min(1),
  quantity: z.int().positive(),
  unitPrice: z.string().regex(/^-?\d+(\.\d+)?$/),
});

// `lines` may be empty: the domain refuses an order without lines (Section 1.3.8).
export const supplierOrderSchema = z.object({
  ref: z.string().min(1), // the supplier's reference, not an Acme order number
  tenantId: z.string().min(1),
  currency: z.string().regex(/^[A-Z]{3}$/),
  lines: z.array(supplierLineSchema).readonly(),
});

export type SupplierLine = z.infer<typeof supplierLineSchema>;
export type SupplierOrder = z.infer<typeof supplierOrderSchema>;

// Never throws: a bad row is an Err whose message lists every issue as `path: message`
// and whose cause is the ZodError, so a caller can still read `issues` and `code`.
export function parseSupplierOrder(
  input: unknown,
): Result<SupplierOrder, ValidationError> {
  const parsed = supplierOrderSchema.safeParse(input);
  if (parsed.success) return ok(parsed.data);
  const issues = parsed.error.issues.map(({ path, message }) =>
    path.length === 0 ? message : `${path.map(String).join(".")}: ${message}`,
  );
  return err(
    new ValidationError(`supplier row is invalid: ${issues.join("; ")}`, {
      cause: parsed.error,
    }),
  );
}
