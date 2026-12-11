// file: examples/3.7/draft/routes/cached/route.ts
import { readPrice } from "@/src/priced";

export async function GET(): Promise<Response> {
  return Response.json(await readPrice());
}
