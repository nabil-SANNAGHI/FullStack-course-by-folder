// file: examples/3.11/deploy-app/variants/cache/stamp/route.ts
import { cacheLife, cacheTag } from "next/cache";
import { connection, NextResponse } from "next/server";

async function getStamp(): Promise<string> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  return `${process.pid}@${new Date().toISOString().slice(11, 23)}`;
}

export async function GET(): Promise<NextResponse> {
  await connection();
  return NextResponse.json({ stamp: await getStamp() });
}
