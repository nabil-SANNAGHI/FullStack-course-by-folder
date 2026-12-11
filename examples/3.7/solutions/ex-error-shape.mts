// file: examples/3.7/solutions/ex-error-shape.mts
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

export function toReply(error: unknown): Reply {
  if (error instanceof SyntaxError) {
    return fail(400, "invalid_json", "The body is not valid JSON.");
  }
  if (error instanceof z.ZodError) {
    return fail(400, "invalid_body", "The body has invalid fields.", flatten(error));
  }
  if (error instanceof NotFoundError) return fail(404, "not_found", error.message);
  // Anything else is our fault: log it, never send its message.
  console.error("unexpected failure", error);
  return fail(500, "internal", "Something went wrong.");
}
