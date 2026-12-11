// file: examples/3.7/get-caching/routes/conn/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  return Response.json({ route: "conn", at: new Date().toISOString() });
}
