// file: examples/3.7/next-request/search/route.ts
import { NextResponse, type NextRequest } from "next/server";

export function GET(request: NextRequest): NextResponse {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  return NextResponse.json({ path: request.nextUrl.pathname, q });
}
