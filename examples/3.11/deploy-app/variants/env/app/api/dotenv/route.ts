import { connection, NextResponse } from "next/server";

// Reports one variable per request; the probe puts it in a .env.local file.
export async function GET(): Promise<NextResponse> {
  await connection();
  return NextResponse.json({ secret: process.env.DOTENV_VALUE ?? null });
}
