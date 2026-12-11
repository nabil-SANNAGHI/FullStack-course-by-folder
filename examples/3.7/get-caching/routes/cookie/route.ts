// file: examples/3.7/get-caching/routes/cookie/route.ts
import { cookies } from "next/headers";

export async function GET(): Promise<Response> {
  const tenant = (await cookies()).get("tenant")?.value ?? null;
  return Response.json({ route: "cookie", tenant });
}
