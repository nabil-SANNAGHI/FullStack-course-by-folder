// file: examples/3.8/proxy-app/variants/tenant.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const tenant = request.cookies.get("tenant")?.value ?? "public";
  const headers = new Headers(request.headers);
  headers.set("x-tenant-id", tenant);
  const response = NextResponse.next({ request: { headers } });
  if (!request.cookies.has("seen")) {
    response.cookies.set("seen", "1", { httpOnly: true });
  }
  return response;
}

export const config = { matcher: ["/who", "/api/tenant"] };
