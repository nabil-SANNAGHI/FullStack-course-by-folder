// file: examples/3.8/proxy-app/variants/directives.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

let cachedCalls = 0;
let serverCalls = 0;

async function cachedCount(): Promise<number> {
  "use cache";
  cachedCalls += 1;
  return cachedCalls;
}

async function serverCount(): Promise<number> {
  "use server";
  serverCalls += 1;
  return serverCalls;
}

async function hits(origin: string, via: string, init: RequestInit): Promise<number> {
  const response = await fetch(`${origin}/api/hit?via=${via}`, init);
  const body: { count: number } = await response.json();
  return body.count;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const origin = request.nextUrl.origin;
  const response = NextResponse.next();
  const set = (name: string, value: number): void => {
    response.headers.set(name, String(value));
  };
  set("x-use-cache", await cachedCount());
  set("x-use-server", await serverCount());
  set("x-force-cache", await hits(origin, "force", { cache: "force-cache" }));
  set("x-revalidate", await hits(origin, "reval", { next: { revalidate: 60 } }));
  return response;
}

export const config = { matcher: ["/catalog"] };
