// file: examples/3.7/get-caching/routes/search/route.ts
import type { NextRequest } from "next/server";

export function GET(request: NextRequest): Response {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  return Response.json({ route: "search", q });
}
