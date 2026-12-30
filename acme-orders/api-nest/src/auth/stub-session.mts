// file: acme-orders/api-nest/src/auth/stub-session.mts
// The session stub of Section 3.8.8 on the server: three fixture tokens and who they
// stand for. The strings are a test fixture, not credentials, and the table is not a
// credential store: Part 08 replaces both with real sessions.
export type Role = "staff" | "shopper";

export interface Session {
  readonly tenantId: string;
  readonly role: Role;
}

export const STUB_TOKENS: ReadonlyMap<string, Session> = new Map<string, Session>([
  ["tok-ana", { tenantId: "t-acme", role: "staff" }],
  ["tok-bo", { tenantId: "t-acme", role: "shopper" }],
  ["tok-gus", { tenantId: "t-globex", role: "staff" }],
]);
