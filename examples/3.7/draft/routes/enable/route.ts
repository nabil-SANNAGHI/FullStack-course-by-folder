// file: examples/3.7/draft/routes/enable/route.ts
import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.DRAFT_SECRET;
  const given = request.nextUrl.searchParams.get("secret");
  if (secret === undefined || secret === "" || given !== secret) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  (await draftMode()).enable();
  return NextResponse.json({ draft: "enabled" });
}
