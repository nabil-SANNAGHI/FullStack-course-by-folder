import { NextResponse } from "next/server";
import { listBody } from "../../../src/api/products";
import { getCatalog } from "../../../src/shop/getCatalog";

// Reads nothing at request time and goes through the tagged cache, so it is prerendered
// and a publish refreshes it (Section 3.7.5).
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(listBody(await getCatalog()));
}
