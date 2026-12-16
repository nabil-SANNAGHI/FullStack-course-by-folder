export type Session = { user: string; tenant: string; role: "staff" | "shopper" };

// Fixture tokens, never real credentials; a real session id is random (Chapter 8.6).
const SESSIONS = new Map<string, Session>([
  ["tok-ana", { user: "ana", tenant: "acme", role: "staff" }],
  ["tok-bo", { user: "bo", tenant: "globex", role: "shopper" }],
]);

// Pure: no cookies(), no headers(), so Proxy, pages, actions and tests can all call it.
export function sessionFromToken(token: string | undefined): Session | null {
  return token === undefined ? null : (SESSIONS.get(token) ?? null);
}
