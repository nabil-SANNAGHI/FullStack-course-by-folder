// file: examples/3.7/next-request/typed/[id]/route.ts
import type { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/typed/[id]">,
): Promise<Response> {
  const { id } = await ctx.params;
  return Response.json({ id });
}
