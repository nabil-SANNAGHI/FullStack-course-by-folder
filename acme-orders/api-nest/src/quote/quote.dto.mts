// file: acme-orders/api-nest/src/quote/quote.dto.mts
// The wire shape of POST /quotes and of the payload of the "quote" message: one schema
// validates both, so the HTTP edge and the service cannot disagree.
import * as z from "zod";

export const quoteBody = z.object({
  lines: z.array(z.object({
    sku: z.string().min(1).max(32),
    quantity: z.number().int().min(0).max(10_000),
    unitPriceMinor: z.number().int().min(0).max(100_000_000),
  })).min(1).max(100),
});

export type QuoteBodyDto = z.output<typeof quoteBody>;
