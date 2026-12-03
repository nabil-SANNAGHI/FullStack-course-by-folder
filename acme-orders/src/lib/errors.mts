// file: acme-orders/src/lib/errors.mts
// Coded errors for Acme Orders (Section 1.7.2): code reads `code`, people read
// `message`. Chapter 1.11 changes this file.

// A leading `|` is allowed; it lets each member sit on its own line.
export type ErrorCode =
  | "INVALID_INPUT" // bad data: trying again cannot help
  | "SUPPLIER_UNAVAILABLE" // the supplier failed for now
  | "SAVE_FAILED" // the store did not save an order
  | "IMPORT_STOPPED"; // an import ended early (ImportError)

export interface AppErrorOptions {
  readonly cause?: unknown; // the error this one wraps
  readonly retryable?: boolean; // may trying again help? false if left out
}

export class AppError extends Error {
  name = "AppError";
  readonly code: ErrorCode;
  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, options: AppErrorOptions = {}) {
    // Pass cause on only when given, so an error without one has no own `cause`.
    super(message, "cause" in options ? { cause: options.cause } : undefined);
    this.code = code;
    this.retryable = options.retryable ?? false;
  }
}

export class ValidationError extends AppError {
  name = "ValidationError";

  constructor(message: string, options: ErrorOptions = {}) {
    // spread copies `cause` if present; bad input is never retryable
    super("INVALID_INPUT", message, { ...options, retryable: false });
  }
}

// Only errors that say so are retried (Section 1.7.6).
export function isRetryable(error: unknown): boolean {
  return error instanceof AppError && error.retryable;
}

// For log lines: any thrown value, Error or not, as text.
export function errorMessage(error: unknown): string {
  return Error.isError(error) ? error.message : String(error);
}
