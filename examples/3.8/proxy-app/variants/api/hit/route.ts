// file: examples/3.8/proxy-app/variants/api/hit/route.ts
import { connection } from "next/server";

const counts = new Map<string, number>();

export async function GET(request: Request): Promise<Response> {
  await connection();
  const via = new URL(request.url).searchParams.get("via") ?? "direct";
  const count = (counts.get(via) ?? 0) + 1;
  counts.set(via, count);
  return Response.json({ via, count });
}
