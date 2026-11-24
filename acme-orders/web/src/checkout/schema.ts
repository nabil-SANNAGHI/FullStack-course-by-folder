// file: acme-orders/web/src/checkout/schema.ts
// The checkout rules. CheckoutForm checks them for quick feedback; the fake server
// checks them again, because only the server's check counts.
import { z } from "zod";

const name = "Enter the customer's name (2 to 80 characters).";

export const checkoutSchema = z.object({
  customer: z.string().trim().min(2, name).max(80, name),
  email: z.email("Enter a valid e-mail address."),
  note: z.string().trim().max(200, "Keep the note to 200 characters."), // "" is fine
});

export type CheckoutInput = z.output<typeof checkoutSchema>;
