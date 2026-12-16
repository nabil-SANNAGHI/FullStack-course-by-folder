import { NextResponse, type NextRequest } from "next/server";
import {
  isProtected,
  isWellFormed,
  rejectsWrite,
  resolveTenant,
  SIGN_IN,
} from "@/src/auth/rules";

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
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico).*)" };
