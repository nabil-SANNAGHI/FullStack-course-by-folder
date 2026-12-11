// file: examples/3.7/idempotent/late/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { sessionFor, store } from "@/src/api/orders";
import { placeOrderLate } from "@/src/api/late";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = sessionFor(request.cookies.get("session")?.value);
  if (session === null) return NextResponse.json(null, { status: 401 });
  const key = request.headers.get("idempotency-key") ?? "";
  const reply = await placeOrderLate(store, session, key, await request.json());
  return NextResponse.json(reply.body, { status: reply.status });
}
