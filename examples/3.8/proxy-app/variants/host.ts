// file: examples/3.8/proxy-app/variants/host.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  headers.set("x-from-url", request.nextUrl.hostname);
  headers.set("x-from-host", request.headers.get("host") ?? "none");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/api/host"] };
