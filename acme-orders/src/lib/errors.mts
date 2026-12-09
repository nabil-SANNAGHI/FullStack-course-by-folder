// file: acme-orders/src/lib/errors.mts
// Coded errors for Acme Orders (Section 1.7.2): code reads `code`, people read
// `message`. The codes are data and the type is derived from it (Section 1.11.4);
// AppError is generic over its code, so a subclass carries its own code in its type.

// `as const` keeps the literal texts (Section 1.10.2), so the array is a readonly tuple.
export const ERROR_CODES = [
  "INVALID_INPUT", // bad data: trying again cannot help
  "SUPPLIER_UNAVAILABLE", // the supplier failed for now
  "SAVE_FAILED", // the store did not save an order
  "IMPORT_STOPPED", // an import ended early (ImportError)
] as const;

// The union of the four texts: the type of one element of ERROR_CODES.
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface AppErrorOptions {
  readonly cause?: unknown; // the error this one wraps
  readonly retryable?: boolean; // may trying again help? false if left out
}

// A bare `AppError` means AppError<ErrorCode>: the code may be any of the four.
export class AppError<Code extends ErrorCode = ErrorCode> extends Error {
  name = "AppError";
  readonly code: Code;
  readonly retryable: boolean;

  constructor(code: Code, message: string, options: AppErrorOptions = {}) {
    // Pass cause on only when given, so an error without one has no own `cause`.
    super(message, "cause" in options ? { cause: options.cause } : undefined);
    this.code = code;
    this.retryable = options.retryable ?? false;
  }
}

export class ValidationError extends AppError<"INVALID_INPUT"> {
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
