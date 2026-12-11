// file: examples/3.7/clinic/routes/after-fixed/route.ts
import { after, connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  console.log("LIVE-HANDLER-RUNNING");
  after(() => console.log("LIVE-AFTER-RAN"));
  return Response.json({ ok: true });
}
