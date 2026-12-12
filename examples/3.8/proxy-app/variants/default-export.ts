// file: examples/3.8/proxy-app/variants/default-export.ts
import { NextResponse } from "next/server";

export default function doorman(): NextResponse {
  return NextResponse.next();
}
