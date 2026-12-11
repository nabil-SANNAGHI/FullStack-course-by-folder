// file: examples/3.8/proxy-app/variants/matcher-star.ts
import { appendFileSync } from "node:fs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  appendFileSync("proxy.log", `${request.method} ${request.nextUrl.pathname}\n`);
  return NextResponse.next();
}

export const config = { matcher: "/backoffice/:path*" };
