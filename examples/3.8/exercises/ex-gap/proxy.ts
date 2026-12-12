// file: examples/3.8/exercises/ex-gap/proxy.ts
// Starter for the exercise "Challenge: find the gap" (Section 3.8.13).
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decide } from "@/src/auth/rules.ts";

const GUARDED = ["/backoffice"];

function guarded(pathname: string): boolean {
  return GUARDED.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get("session")?.value;
  const decision = decide(request.nextUrl.pathname, token, guarded);
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: "/backoffice/:path*" };
