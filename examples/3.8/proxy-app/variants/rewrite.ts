// file: examples/3.8/proxy-app/variants/rewrite.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const tenant = request.cookies.get("tenant")?.value ?? "public";
  const headers = new Headers(request.headers);
  headers.set("x-tenant-id", tenant);
  const target = new URL("/who", request.url);
  if (request.nextUrl.pathname === "/lost") {
    return NextResponse.rewrite(target);
  }
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = { matcher: ["/lost", "/kept"] };
