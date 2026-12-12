// file: examples/3.8/proxy-app/variants/answers.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (pathname === "/old-products") {
    return NextResponse.rewrite(new URL("/catalog", request.url));
  }
  if (pathname === "/go") {
    return NextResponse.redirect(new URL("/catalog", request.url));
  }
  if (pathname === "/go-302") {
    return NextResponse.redirect(new URL("/catalog", request.url), 302);
  }
  if (pathname.startsWith("/backoffice") && !request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url), 302);
  }
  if (pathname === "/api/echo" && request.method === "POST") {
    if (!request.headers.has("idempotency-key")) {
      const error = { error: "Idempotency-Key header is required" };
      return NextResponse.json(error, { status: 400 });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/old-products", "/go", "/go-302", "/backoffice/:path*", "/api/echo"],
};
