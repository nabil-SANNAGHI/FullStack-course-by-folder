// file: examples/3.7/get-caching/routes/frozen/route.ts
import { listProducts } from "@/src/store";

export function GET(): Response {
  return Response.json(listProducts());
}
