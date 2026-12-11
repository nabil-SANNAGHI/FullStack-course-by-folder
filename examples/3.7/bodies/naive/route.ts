// file: examples/3.7/bodies/naive/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { addLine } from "@/src/api/core";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const reply = addLine({ tenant: "acme" }, await request.json());
  return NextResponse.json(reply.body, { status: reply.status });
}
