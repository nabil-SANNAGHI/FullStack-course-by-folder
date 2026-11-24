// file: examples/2.8/broken/unchecked-data.ts
// Broken on purpose: the result is used before `success` is checked.
import { checkoutSchema } from "../checkout-schema.ts";

const result = checkoutSchema.safeParse({ quantity: "3" });
console.log(result.data.quantity * 2);
