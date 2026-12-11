// file: examples/3.7/draft/routes/after-static/route.ts
import { after } from "next/server";

export function GET(): Response {
  console.log("STATIC-HANDLER-RUNNING");
  after(() => console.log("STATIC-AFTER-RAN"));
  return Response.json({ ok: true });
}
