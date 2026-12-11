import { connection, NextResponse } from "next/server";
import { health } from "../../../src/api/health";

// connection() opts this route into request time: a probe needs a fresh answer.
export async function GET(): Promise<NextResponse> {
  await connection();
  return NextResponse.json(health(process.uptime(), new Date()));
}
