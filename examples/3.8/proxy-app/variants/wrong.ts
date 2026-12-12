// file: examples/3.8/proxy-app/variants/wrong.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const tenant = request.cookies.get("tenant")?.value ?? "public";
  const headers = new Headers({ "x-tenant-id": tenant });
  return NextResponse.next({ headers });
}

export const config = { matcher: ["/who"] };
