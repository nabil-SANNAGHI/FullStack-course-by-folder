// file: examples/3.8/proxy-app/variants/gap.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decide } from "@/src/auth/rules.ts";

// The guard is right; the matcher below lets it see /backoffice and nothing under it.
export function proxy(request: NextRequest): NextResponse {
  const token = request.cookies.get("session")?.value;
  const decision = decide(request.nextUrl.pathname, token);
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), 302);
  }
  return NextResponse.next();
}

export const config = { matcher: "/backoffice" };
