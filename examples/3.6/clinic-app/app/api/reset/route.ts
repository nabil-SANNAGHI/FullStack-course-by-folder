// file: examples/3.6/clinic-app/app/api/reset/route.ts
import { connection } from "next/server";
import { reset } from "../../store";

export async function POST(): Promise<Response> {
  await connection();
  reset();
  return Response.json({ reset: true });
}
