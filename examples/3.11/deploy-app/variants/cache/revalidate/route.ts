// file: examples/3.11/deploy-app/variants/cache/revalidate/route.ts
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(): Promise<NextResponse> {
  revalidateTag("products", { expire: 0 });
  return NextResponse.json({ revalidated: "products" });
}
