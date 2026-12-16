// file: examples/3.11/deploy-app/variants/cache/stamp-remote/route.ts
import { cacheLife, cacheTag } from "next/cache";
import { connection, NextResponse } from "next/server";

const now = (): string => `${process.pid}@${new Date().toISOString().slice(11, 23)}`;

async function getLocal(): Promise<string> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  return now();
}

async function getRemote(): Promise<string> {
  "use cache: remote";
  cacheTag("products");
  cacheLife("hours");
  return now();
}

export async function GET(): Promise<NextResponse> {
  await connection();
  return NextResponse.json({ local: await getLocal(), remote: await getRemote() });
}
