import { cookies, headers } from "next/headers";
import { sessionFromToken, type Session } from "../auth/session";

export type { Session };

// Set by proxy.ts from the tenant cookie (Section 3.8.11); "public" where Proxy
// did not run.
export async function getTenant(): Promise<string> {
  return (await headers()).get("x-tenant-id") ?? "public";
}

export async function getSession(): Promise<Session | null> {
  return sessionFromToken((await cookies()).get("session")?.value);
}

// The permission rule, kept pure so a test can call it without a request.
export function canPublish(session: Session): boolean {
  return session.role === "staff";
}
