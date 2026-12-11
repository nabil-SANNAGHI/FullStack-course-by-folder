// file: examples/3.7/bff/routes/products/route.ts
import { connection } from "next/server";
import { getCatalog } from "@/src/catalog";

export async function GET(): Promise<Response> {
  await connection();
  console.log("ROUTE-RAN products");
  return Response.json(await getCatalog());
}
