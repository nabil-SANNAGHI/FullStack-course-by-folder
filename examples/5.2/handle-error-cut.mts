// file: examples/5.2/handle-error-cut.mts
// A CUT COPY of mapError and handleError from Section 4.8.8
// (acme-orders/server/src/http/error-handler.mts): no AppError, a plain log function.
// toKnownError is new: it turns a body-parser error into an HttpError.
import type { ErrorRequestHandler, Response } from "express";

export type Log = (
  level: string,
  message: string,
  fields: Record<string, unknown>,
) => void;

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function mapError(error: unknown) {
  if (error instanceof HttpError) {
    return { status: error.status, code: error.code, message: error.message };
  }
  if (error instanceof URIError) {
    return { status: 400, code: "BAD_URL", message: "bad %" };
  }
  return { status: 500, code: "INTERNAL", message: "" }; // a bug: say nothing
}

export function handleError(res: Response, error: unknown, log: Log): void {
  const { status, code, message } = mapError(error);
  if (status >= 500) log("error", "request failed", { code });
  else log("warn", "request rejected", { code, status });
  if (res.headersSent) return void res.destroy();
  if (status === 413) res.set("connection", "close"); // an unread body
  res.status(status).json({ error: message === "" ? { code } : { code, message } });
}

// body-parser errors carry `status` and `type` but are not HttpErrors.
export function toKnownError(err: unknown): unknown {
  const { status, type } = (err ?? {}) as { status?: unknown; type?: unknown };
  if (typeof status !== "number" || typeof type !== "string") return err;
  if (type === "entity.too.large") return new HttpError(413, "BODY_TOO_LARGE", "too big");
  if (type === "entity.parse.failed") return new HttpError(400, "BAD_JSON", "bad JSON");
  if (status >= 400 && status < 500) return new HttpError(status, "BAD_REQUEST", "bad");
  return err;
}

export const errorLayer = (log: Log): ErrorRequestHandler =>
  (err: unknown, _req, res, _next) => handleError(res, toKnownError(err), log);
