// file: examples/3.8/proxy-app/variants/api/echo/route.ts
import { appendFileSync } from "node:fs";

export async function POST(request: Request): Promise<Response> {
  const key = request.headers.get("idempotency-key");
  appendFileSync("handler.log", `POST /api/echo key=${key}\n`);
  return Response.json({ handler: "ran" });
}
