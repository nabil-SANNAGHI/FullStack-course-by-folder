import { type NextRequest, NextResponse } from "next/server";
import { productReply } from "../../../../src/api/products";
import { getCatalog } from "../../../../src/shop/getCatalog";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ sku: string }> },
): Promise<NextResponse> {
  const { sku } = await context.params;
  const tenant = request.cookies.get("tenant")?.value ?? "public";
  const reply = productReply(await getCatalog(), sku, tenant);
  return NextResponse.json(reply.body, { status: reply.status });
}
