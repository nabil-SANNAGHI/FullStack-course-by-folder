// file: examples/3.7/bodies/outside/cookie-route.ts
import { cookies } from "next/headers";

export async function GET(): Promise<Response> {
  const token = (await cookies()).get("session")?.value ?? null;
  return Response.json({ token });
}
