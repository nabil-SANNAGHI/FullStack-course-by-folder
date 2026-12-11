// file: examples/3.7/clinic/routes/params/[id]/route.ts
import type { NextRequest } from "next/server";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, ctx: Context): Promise<Response> {
  const { id } = await ctx.params;
  return Response.json({ id });
}
