// file: examples/3.8/proxy-app/variants/api/tenant-data/route.ts
import { cookies, headers } from "next/headers";
import { sessionFromToken } from "@/src/auth/session.ts";

// Routing says which tenant was asked for; the secure check says who is asking.
export async function GET(): Promise<Response> {
  const tenant = (await headers()).get("x-tenant-id");
  const session = sessionFromToken((await cookies()).get("session")?.value);
  if (session === null) return Response.json({ error: "sign in" }, { status: 401 });
  if (session.tenant !== tenant) {
    return Response.json({ error: "wrong tenant" }, { status: 403 });
  }
  return Response.json({ tenant, orders: 3 });
}
