// file: examples/3.8/proxy-app/src/auth/dal.ts
import { sessionFromToken } from "./session.ts";
import type { Session } from "./session.ts";

export class Refused extends Error {
  readonly status: 401 | 403;
  constructor(status: 401 | 403) {
    super(`refused ${status}`);
    this.status = status;
  }
}

// Secure check: look the token up in the session store, next to the data it guards.
export function requireStaff(token: string | undefined): Session {
  const session = sessionFromToken(token);
  if (session === null) throw new Refused(401);
  if (session.role !== "staff") throw new Refused(403);
  return session;
}
