// file: examples/2.8/parse-formdata.ts
import { z } from "zod";
import { checkoutSchema } from "./checkout-schema.ts";

function formDataOf(fields: Record<string, string>): FormData {
  const formData = new FormData(); // what a submitted form hands the action
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}

function check(title: string, schema: z.ZodType, fields: Record<string, string>) {
  const result = schema.safeParse(Object.fromEntries(formDataOf(fields)));
  console.log(title);
  console.log(result.success ? result.data : z.flattenError(result.error));
}

const filled = {
  customer: " Ada ", email: "ada@example.com", productId: "mug", quantity: "3", note: "",
};
check("valid", checkoutSchema, filled);
check("invalid", checkoutSchema,
  { ...filled, customer: "", email: "ada@", quantity: "0", note: "x".repeat(120) });

// What if (b): an optional e-mail field left empty sends "", not undefined.
const optional = checkoutSchema.extend({ email: z.email().optional() });
check("(b) .optional(), field empty", optional, { ...filled, email: "" });
const emptyAllowed = checkoutSchema.extend({ email: z.email().or(z.literal("")) });
check('(b) .or(z.literal("")), field empty', emptyAllowed, { ...filled, email: "" });
