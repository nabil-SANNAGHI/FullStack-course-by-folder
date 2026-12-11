// file: examples/3.7/broken/noawait/[id]/route.ts
import type { NextRequest } from "next/server";

type Context = { params: Promise<{ id: string }> };

export function GET(_request: NextRequest, ctx: Context): Response {
  const { id } = ctx.params;
  return Response.json({ id });
}
