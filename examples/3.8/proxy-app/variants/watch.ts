// file: examples/3.8/proxy-app/variants/watch.ts
import { appendFileSync } from "node:fs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const rsc = request.headers.get("rsc");
  const prefetch = request.headers.get("next-router-prefetch");
  const line = `${request.method} ${pathname}${search} rsc=${rsc} prefetch=${prefetch}`;
  appendFileSync("proxy.log", `${line}\n`);
  if (pathname === "/note" && !request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/catalog", "/note"] };
