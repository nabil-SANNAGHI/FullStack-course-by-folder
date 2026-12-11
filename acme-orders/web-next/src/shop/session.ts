import { cookies } from "next/headers";

export type Session = { user: string; tenant: string; role: "staff" | "shopper" };

// Fixed tokens keep the lab small; a real session id is random (Section 8.6).
const SESSIONS = new Map<string, Session>([
  ["tok-ana", { user: "ana", tenant: "acme", role: "staff" }],
  ["tok-bo", { user: "bo", tenant: "globex", role: "shopper" }],
]);

export async function getTenant(): Promise<string> {
  return (await cookies()).get("tenant")?.value ?? "public";
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get("session")?.value;
  return token === undefined ? null : (SESSIONS.get(token) ?? null);
}

// The permission rule, kept pure so a test can call it without a request.
export function canPublish(session: Session): boolean {
  return session.role === "staff";
}
