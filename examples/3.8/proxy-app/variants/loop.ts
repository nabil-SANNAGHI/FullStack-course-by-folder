// file: examples/3.8/proxy-app/variants/loop.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
