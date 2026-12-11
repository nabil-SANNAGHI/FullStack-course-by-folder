// file: examples/3.7/clinic/routes/counter-count/route.ts
import { connection } from "next/server";
import { read } from "@/src/counter";

export async function GET(): Promise<Response> {
  await connection();
  return Response.json(read());
}
