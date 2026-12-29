// file: acme-orders/api-express/src/orders/schemas.mts
// The two schemas of the order routes. The query: `limit` is digits (a regex), then a
// number, then 1 to 100, 20 when absent; z.coerce.number() would let "0x10" and "1e2"
// through (Section 5.2.4). Unknown keys are stripped. The body: an adapter over the
// core's parseSupplierOrder, because the core does not export its schema, and its
// message becomes the one issue.
import { parseSupplierOrder } from "acme-orders";
import * as z from "zod";
import { CursorError, decodeCursor } from "../../../server/src/codec/cursor.mts";

const cursor = z.string().transform((text, ctx) => {
  try {
    return decodeCursor(text);
  } catch (error) {
    if (!(error instanceof CursorError)) throw error;
    ctx.issues.push({ code: "custom", message: error.message, input: text });
    return z.NEVER;
  }
});

export const listQuery = z.object({
  limit: z.string().regex(/^\d{1,3}$/, "limit must be a whole number")
    .transform(Number).pipe(z.int().min(1).max(100)).default(20),
  cursor: cursor.optional(),
});

export const orderBody = z.unknown().transform((input, ctx) => {
  const parsed = parseSupplierOrder(input);
  if (parsed.ok) return parsed.value;
  ctx.issues.push({ code: "custom", message: parsed.error.message, input });
  return z.NEVER;
});
