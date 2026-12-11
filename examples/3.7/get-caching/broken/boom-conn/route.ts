// file: examples/3.7/get-caching/broken/boom-conn/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  throw new Error("secret detail");
}
