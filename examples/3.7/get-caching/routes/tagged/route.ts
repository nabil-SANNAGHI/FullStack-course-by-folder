// file: examples/3.7/get-caching/routes/tagged/route.ts
import { getCatalog } from "@/src/catalog";

export async function GET(): Promise<Response> {
  return Response.json(await getCatalog());
}
