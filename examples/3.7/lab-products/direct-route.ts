// file: examples/3.7/lab-products/direct-route.ts
// Copied to app/api/direct/route.ts by probe-lab.sh (runs 2 and 3): a handler that reads
// the store itself instead of going through the tagged getCatalog() read.
import { connection, NextResponse } from "next/server";
import { listBody } from "../../../src/api/products";
import { listProducts } from "../../../src/products/listProducts";

export async function GET(): Promise<NextResponse> {
  await connection();
  return NextResponse.json(listBody(listProducts()));
}
