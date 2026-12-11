// file: examples/3.7/exercises/ex-error-shape.mts
// Starter for the exercise "Guided: one error shape" (Section 3.7.13).
import * as z from "zod";

export type Fields = Record<string, string[] | undefined>;
export type ApiError = { error: { code: string; message: string; fields?: Fields } };
export type Reply = { status: number; body: ApiError };

export class NotFoundError extends Error {}

export function fail(status: number, code: string, message: string, fields?: Fields) {
  const error = fields === undefined ? { code, message } : { code, message, fields };
  return { status, body: { error } } satisfies Reply;
}

export function flatten(error: z.ZodError): Fields {
  return z.flattenError(error).fieldErrors;
}

// Bug: every failure becomes a 500 that leaks the thrown message.
// Map: SyntaxError -> 400 invalid_json, ZodError -> 400 invalid_body with fields,
// NotFoundError -> 404 not_found, anything else -> 500 internal, generic message.
export function toReply(error: unknown): Reply {
  const message = error instanceof Error ? error.message : String(error);
  return fail(500, "internal", message);
}
