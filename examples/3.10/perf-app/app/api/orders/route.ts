import { type NextRequest, NextResponse } from "next/server";
import { ordersOf, placeOrder, refusal } from "../../../src/api/orders";
import { fail, orderStore, type OrderReply } from "../../../src/orders/orderStore";
import { getCatalog } from "../../../src/shop/getCatalog";
import { getSession, getTenant, type Session } from "../../../src/shop/session";

function send(reply: OrderReply): NextResponse {
  const headers: Record<string, string> = {};
  if (reply.replayed) headers["idempotent-replayed"] = "true";
  return NextResponse.json(reply.body, { status: reply.status, headers });
}

type Caller = { session: Session } | { response: NextResponse };

// 401 has an empty body: a machine caller needs the status, not a page.
async function caller(): Promise<Caller> {
  const session = await getSession();
  const status = refusal(session, await getTenant());
  if (session === null) return { response: new NextResponse(null, { status: 401 }) };
  if (status === 403) {
    const message = "This session belongs to another tenant.";
    return { response: send(fail(403, "wrong_tenant", message)) };
  }
  return { session };
}

export async function GET(): Promise<NextResponse> {
  const who = await caller();
  if ("response" in who) return who.response;
  return NextResponse.json({ orders: ordersOf(orderStore, who.session) });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const who = await caller();
  if ("response" in who) return who.response;
  const key = request.headers.get("idempotency-key")?.trim() ?? "";
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return send(fail(400, "invalid_json", "The body is not valid JSON."));
  }
  try {
    const catalog = await getCatalog();
    return send(await placeOrder(orderStore, catalog, who.session, key, input));
  } catch (error) {
    console.error("orders: unexpected failure", error);
    return send(fail(500, "internal", "Something went wrong."));
  }
}
