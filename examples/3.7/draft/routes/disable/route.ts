// file: examples/3.7/draft/routes/disable/route.ts
import { draftMode } from "next/headers";

export async function GET(): Promise<Response> {
  (await draftMode()).disable();
  return Response.json({ draft: "disabled" });
}
