// file: examples/3.6/actions-app/app/authz/session.ts
import { cookies } from "next/headers";
import { sessions, type Session } from "./store";

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get("session")?.value;
  return token === undefined ? null : (sessions.get(token) ?? null);
}
