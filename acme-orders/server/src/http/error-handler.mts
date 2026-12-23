// file: acme-orders/server/src/http/error-handler.mts
// The error-to-response mapping (Section 4.8.8): one pure function from any thrown
// value to a status, a stable code and what a caller may be told, and the one place
// that answers and logs. A 5xx never carries a message; a bug is logged in full.
import type { ServerResponse } from "node:http";
import { AppError } from "acme-orders";
import type { ErrorCode } from "acme-orders";
import type { Logger } from "../log/logger.mts";
import { HttpError } from "./body.mts";

// A new ErrorCode member is a compile error here until it is given a status.
export const STATUS_BY_CODE = {
  INVALID_INPUT: 400,
  SUPPLIER_UNAVAILABLE: 503,
  SAVE_FAILED: 500,
  IMPORT_STOPPED: 500,
} as const satisfies Record<ErrorCode, number>;

export interface Mapped {
  readonly status: number; // 0: write no response
  readonly code: string; // the stable error code a client may branch on
  readonly message?: string; // a 4xx only; a 5xx never shows one
  readonly operational: boolean;
  readonly clientGone: boolean;
}

// Codes that mean the client left (Section 4.7.5).
const GONE = new Set(["ECONNRESET", "EPIPE", "ERR_STREAM_PREMATURE_CLOSE", "ABORT_ERR"]);

function shape(status: number, code: string, message: string, operational: boolean) {
  const mapped: Mapped = { status, code, operational, clientGone: false };
  return status < 500 ? { ...mapped, message } : mapped;
}

export function mapError(error: unknown): Mapped {
  const raw = Error.isError(error) && "code" in error ? error.code : undefined;
  if (typeof raw === "string" && GONE.has(raw)) {
    return { status: 0, code: raw, operational: true, clientGone: true };
  }
  if (error instanceof HttpError) {
    return shape(error.status, error.code, error.message, true);
  }
  if (error instanceof AppError) {
    const code: ErrorCode = error.code; // indexing after instanceof would be `any`
    return shape(STATUS_BY_CODE[code], code, error.message, true);
  }
  if (error instanceof URIError) return shape(400, "BAD_URL", "bad %-escape", true);
  return shape(500, "INTERNAL", "", false); // a bug: the caller learns nothing
}

// The log gets the error itself (the logger copies name, message and stack); the
// caller gets the mapped body. `log` carries the request id from the context.
export function handleError(res: ServerResponse, error: unknown, log: Logger): void {
  const mapped = mapError(error);
  if (mapped.clientGone) {
    log.info("client left", { code: mapped.code });
    return void res.destroy(); // nobody is listening: write nothing
  }
  if (mapped.status >= 500) log.error("request failed", { code: mapped.code, error });
  else log.warn("request rejected", { code: mapped.code, status: mapped.status });
  if (res.headersSent) return void res.destroy(); // too late for a status line
  const { code, message } = mapped;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (mapped.status === 413) headers["connection"] = "close"; // an unread body
  const body = { error: message === undefined ? { code } : { code, message } };
  res.writeHead(mapped.status, headers).end(JSON.stringify(body));
}
