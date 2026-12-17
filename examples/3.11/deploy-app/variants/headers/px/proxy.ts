import { NextResponse, type NextRequest } from "next/server";
import {
  isProtected,
  isWellFormed,
  rejectsWrite,
  resolveTenant,
  SIGN_IN,
} from "@/src/auth/rules";

const SECURITY: Array<[string, string]> = [
  ["Strict-Transport-Security", "max-age=63072000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["X-Frame-Options", "DENY"],
];

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const hasKey = (request.headers.get("idempotency-key") ?? "").trim() !== "";
  if (rejectsWrite(request.method, pathname, hasKey)) {
    const message = "Send an Idempotency-Key header.";
    const body = { error: { code: "missing_key", message } };
    return NextResponse.json(body, { status: 400 });
  }
  if (isProtected(pathname) && !isWellFormed(request.cookies.get("session")?.value)) {
    return NextResponse.redirect(new URL(SIGN_IN, request.url), 302);
  }
  // set() overwrites any x-tenant-id the client sent (Section 3.8.5).
  const headers = new Headers(request.headers);
  headers.set("x-tenant-id", resolveTenant(request.cookies.get("tenant")?.value));
  if (pathname === "/old-products") {
    const target = new URL("/catalog", request.url);
    return NextResponse.rewrite(target, { request: { headers } });
  }
  const response = NextResponse.next({ request: { headers } });
  for (const [key, value] of SECURITY) response.headers.set(key, value);
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
