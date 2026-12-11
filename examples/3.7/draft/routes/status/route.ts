// file: examples/3.7/draft/routes/status/route.ts
import { draftMode } from "next/headers";

export async function GET(): Promise<Response> {
  const { isEnabled } = await draftMode();
  return Response.json({ isEnabled });
}
