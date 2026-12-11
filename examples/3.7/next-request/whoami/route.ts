// file: examples/3.7/next-request/whoami/route.ts
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const fromRequest = request.cookies.get("tenant")?.value ?? null;
  const fromHelper = (await cookies()).get("tenant")?.value ?? null;
  const res = NextResponse.json({ fromRequest, fromHelper });
  res.cookies.set("seen", "1", { httpOnly: true });
  return res;
}
