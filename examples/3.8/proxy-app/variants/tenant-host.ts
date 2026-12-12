// file: examples/3.8/proxy-app/variants/tenant-host.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveTenant } from "@/src/auth/tenant.ts";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const cookie = request.cookies.get("tenant")?.value;
  const host = request.headers.get("host");
  const { tenant, rewriteTo } = resolveTenant(host, pathname, cookie);
  const headers = new Headers(request.headers);
  headers.set("x-tenant-id", tenant);
  if (rewriteTo !== null) {
    const target = new URL(rewriteTo, request.url);
    return NextResponse.rewrite(target, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
