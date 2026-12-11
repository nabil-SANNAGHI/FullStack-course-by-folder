// file: examples/3.7/draft/routes/staff/route.ts
import { draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { canPublish, getSession } from "@/src/session";

export async function GET(): Promise<NextResponse> {
  const session = await getSession();
  if (session === null) return new NextResponse(null, { status: 401 });
  if (!canPublish(session)) return new NextResponse(null, { status: 403 });
  (await draftMode()).enable();
  return NextResponse.json({ draft: "enabled", by: session.user });
}
