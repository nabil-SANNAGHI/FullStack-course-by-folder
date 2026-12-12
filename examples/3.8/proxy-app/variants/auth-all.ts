// file: examples/3.8/proxy-app/variants/auth-all.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decide } from "@/src/auth/rules.ts";

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get("session")?.value;
  const decision = decide(request.nextUrl.pathname, token, () => true);
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
