// file: examples/5.2/layers/orders/schemas.mts
// The schemas: what a request body may contain (Section 5.2.5).
import * as z from "zod";

export const newOrder = z.object({
  ref: z.string().min(1, "empty"),
  qty: z.int("not an integer"),
});

export type NewOrder = z.output<typeof newOrder>;
