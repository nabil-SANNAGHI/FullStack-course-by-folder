// file: examples/3.7/next-request/items/[id]/route.ts
import { NextResponse, type NextRequest } from "next/server";

const ITEMS = ["mug", "pen"];

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, ctx: Context): Promise<NextResponse> {
  const { id } = await ctx.params;
  const name = ITEMS[Number(id)];
  if (name === undefined) {
    return NextResponse.json({ error: "no such item" }, { status: 404 });
  }
  return NextResponse.json({ id, name });
}
