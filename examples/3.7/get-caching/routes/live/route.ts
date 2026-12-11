// file: examples/3.7/get-caching/routes/live/route.ts
import { connection } from "next/server";
import { listProducts } from "@/src/store";

export async function GET(): Promise<Response> {
  await connection();
  return Response.json(listProducts());
}
