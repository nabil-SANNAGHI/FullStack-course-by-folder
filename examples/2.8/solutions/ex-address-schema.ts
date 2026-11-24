// file: examples/2.8/solutions/ex-address-schema.ts
import { z } from "zod";

export const addressSchema = z.object({
  street: z.string().trim().min(1, "Enter the street."),
  line2: z.string().trim().max(60), // optional field: an empty input sends ""
  postalCode: z.string().regex(/^\d{5}$/, "Use five digits."),
  floor: z.coerce.number().int().min(0).max(200), // FormData gives "3", not 3
});

export type Address = z.output<typeof addressSchema>;
