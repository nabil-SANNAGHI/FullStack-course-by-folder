// file: examples/3.8/proxy-app/variants/slow.ts
import { NextResponse } from "next/server";

export async function proxy(): Promise<NextResponse> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return NextResponse.next();
}

export const config = { matcher: ["/catalog"] };
