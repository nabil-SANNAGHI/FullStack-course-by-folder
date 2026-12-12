// file: examples/3.8/proxy-app/variants/runtime-edge.ts
import { NextResponse } from "next/server";

export function proxy(): NextResponse {
  return NextResponse.next();
}

export const config = { runtime: "edge" };
