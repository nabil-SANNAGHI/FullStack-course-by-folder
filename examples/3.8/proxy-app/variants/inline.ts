// file: examples/3.8/proxy-app/variants/inline.ts
import { appendFileSync } from "node:fs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function isBackoffice(pathname: string): boolean {
  return pathname === "/backoffice" || pathname.startsWith("/backoffice/");
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const verdict = isBackoffice(pathname) ? "guard" : "skip";
  appendFileSync("proxy.log", `${request.method} ${pathname} ${verdict}\n`);
  return NextResponse.next();
}
