// file: examples/3.8/proxy-app/variants/prefix-guard.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decide } from "@/src/auth/rules.ts";

// Guards the prefix /backoffice only (isProtected); every path reaches this function.
export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get("session")?.value;
  const decision = decide(request.nextUrl.pathname, token);
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
