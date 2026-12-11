// file: examples/3.7/clinic/routes/add/route.ts
import { addProduct } from "@/src/store";

export function POST(): Response {
  addProduct({ sku: "mug-03", name: "Mug", priceCents: 1200 });
  return Response.json({ added: "mug-03" }, { status: 201 });
}
