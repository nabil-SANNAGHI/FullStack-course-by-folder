// file: examples/3.7/get-caching/routes/cached/route.ts
import { cacheLife } from "next/cache";

async function stamp(): Promise<string> {
  "use cache";
  cacheLife("minutes");
  return new Date().toISOString();
}

export async function GET(): Promise<Response> {
  return Response.json({ route: "cached", at: await stamp() });
}
