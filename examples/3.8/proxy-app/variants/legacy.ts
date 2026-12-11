// file: examples/3.8/proxy-app/variants/legacy.ts
import { NextResponse } from "next/server";

export function middleware(): NextResponse {
  return NextResponse.next();
}
