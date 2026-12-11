// file: examples/3.7/idempotent/orders/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { fail, listOrders, placeOrder, sessionFor, store } from "@/src/api/orders";
import type { Reply } from "@/src/api/orders";

function send(reply: Reply): NextResponse {
  const headers: Record<string, string> = {};
  if (reply.replayed) headers["idempotent-replayed"] = "true";
  return NextResponse.json(reply.body, { status: reply.status, headers });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = sessionFor(request.cookies.get("session")?.value);
  if (session === null) return send(fail(401, "unauthorized", "Sign in first."));
  return NextResponse.json(listOrders(store, session));
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = sessionFor(request.cookies.get("session")?.value);
  if (session === null) return send(fail(401, "unauthorized", "Sign in first."));
  const key = request.headers.get("idempotency-key")?.trim() ?? "";
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return send(fail(400, "invalid_json", "The body is not valid JSON."));
  }
  try {
    return send(await placeOrder(store, session, key, input));
  } catch (error) {
    console.error("orders: unexpected failure", error);
    return send(fail(500, "internal", "Something went wrong."));
  }
}
