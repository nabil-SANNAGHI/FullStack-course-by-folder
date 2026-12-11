// file: examples/3.7/bff/routes/count/route.ts
import { connection } from "next/server";
import { countItems } from "@/src/store";

export async function GET(): Promise<Response> {
  await connection();
  return Response.json({ count: countItems("acme", "ana") });
}
