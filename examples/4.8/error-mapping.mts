// file: examples/4.8/error-mapping.mts
// Prototype of the error-to-response mapping (the lab version is Section 4.8.12).
// AppError, ErrorCode and HttpError are the real classes; the server is a cut.
import {
  AppError,
  type ErrorCode,
} from "../../acme-orders/src/lib/errors.mts";
import { HttpError } from "../../acme-orders/server/src/http/body.mts";

// A new ErrorCode member makes this object a compile error until it is mapped.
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
    const code: ErrorCode = error.code;
    return shape(STATUS_BY_CODE[code], code, error.message, true);
  }
  if (error instanceof URIError) return shape(400, "BAD_URL", "bad %-escape", true);
  return shape(500, "INTERNAL", "", false); // a bug: the caller learns nothing
}
