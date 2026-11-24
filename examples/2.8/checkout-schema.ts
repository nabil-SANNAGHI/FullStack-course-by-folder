// file: examples/2.8/checkout-schema.ts
// The checkout rules, imported by the form (client) and by the fake server alike.
import { z } from "zod";

export const checkoutSchema = z.object({
  customer: z.string().trim().min(1, "Enter the customer's name."),
  email: z.email("Enter a valid e-mail address."),
  productId: z.enum(["mug", "lamp"]),
  quantity: z.coerce.number().int().min(1).max(10), // FormData gives "3", not 3
  note: z.string().trim().max(100), // an empty field sends "", which passes
});

export type CheckoutValues = z.input<typeof checkoutSchema>; // what the form sends
export type Checkout = z.output<typeof checkoutSchema>; // what the code receives
