// file: examples/3.7/bodies/schema.ts
import * as z from "zod";

// One rule sheet (Section 1.12.8). A JSON body already carries real numbers, so
// unlike the form schema of Section 3.6.5 there is no `z.coerce`.
export const lineSchema = z.object({
  tenant: z.string().min(1, "Name a tenant."),
  sku: z.string().trim().min(3, "Choose a product."),
  quantity: z
    .int("Enter a whole number.")
    .min(1, "Order at least 1.")
    .max(10, "Order at most 10."),
});

export type Line = z.infer<typeof lineSchema>;
