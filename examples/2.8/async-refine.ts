// file: examples/2.8/async-refine.ts
// What if (a): one rule asks the server, so validation becomes asynchronous.
import { checkoutSchema } from "./checkout-schema.ts";
import { createFakeApi } from "./fake-api.ts";
import { validateForm } from "./validate-form.ts";

const api = createFakeApi({ latencyMs: 50 });
const inStock = async (id: string) =>
  (await api.getProducts("acme-us")).some((p) => p.id === id && p.stock > 0);
const liveSchema = checkoutSchema.extend({
  productId: checkoutSchema.shape.productId.refine(inStock, "Sold out."),
});

const formData = new FormData();
const fields = { customer: "Ada", email: "ada@example.com", productId: "lamp",
  quantity: "1", note: "" };
for (const [name, value] of Object.entries(fields)) formData.set(name, value);

const pending = liveSchema["~standard"].validate(Object.fromEntries(formData));
console.log("validate returned a Promise:", pending instanceof Promise);
try {
  liveSchema.safeParse(Object.fromEntries(formData)); // the synchronous API
} catch (error) {
  console.log("safeParse threw:");
  console.log(String(error));
}
const checked = await validateForm(liveSchema, formData);
console.log(`validateForm awaited it: ok ${checked.ok}`);
await pending;
