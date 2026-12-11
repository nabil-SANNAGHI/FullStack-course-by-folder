// file: examples/3.7/bodies/core.ts
import * as z from "zod";
import { lineSchema, type Line } from "./schema";

export type Session = { tenant: string };
export type Fields = Record<string, string[] | undefined>;
export type ApiError = { error: { code: string; message: string; fields?: Fields } };
export type Reply = { status: number; body: Line | ApiError };

const SESSIONS: Record<string, Session> = {
  "tok-ana": { tenant: "acme" },
  "tok-bo": { tenant: "globex" },
};

export function sessionFor(token: string | undefined): Session | null {
  return token === undefined ? null : (SESSIONS[token] ?? null);
}

export function fail(
  status: number,
  code: string,
  message: string,
  fields?: Fields,
): Reply {
  const error = fields === undefined ? { code, message } : { code, message, fields };
  return { status, body: { error } };
}

// Stands in for a database read; "down-00" simulates an outage.
function exists(sku: string): boolean {
  if (sku === "down-00") throw new Error("connect ECONNREFUSED 10.0.0.5:5432");
  return sku === "tea-01" || sku === "cup-02";
}

export function addLine(session: Session, input: unknown): Reply {
  const parsed = lineSchema.safeParse(input);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return fail(400, "invalid_body", "The body has invalid fields.", fields);
  }
  const line = parsed.data;
  if (line.tenant !== session.tenant) return fail(403, "forbidden", "Not your tenant.");
  if (!exists(line.sku)) return fail(404, "not_found", `No product ${line.sku}.`);
  return { status: 201, body: line };
}
