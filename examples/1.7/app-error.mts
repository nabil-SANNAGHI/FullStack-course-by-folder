// file: examples/1.7/app-error.mts
// Error classes shared by Chapter 1.7's examples. This module prints nothing.

// Error codes: stable strings for code to check; messages are for humans.
export type ErrorCode = "INVALID_INPUT" | "SUPPLIER_DOWN" | "IMPORT_FAILED";

export class AppError extends Error {
  name = "AppError"; // own field: String(error) and the stack print this name
  readonly code: ErrorCode;
  readonly retryable: boolean; // may trying again help? (Section 1.7.6)

  // ErrorOptions is lib's name for { cause?: unknown }
  constructor(
    message: string,
    code: ErrorCode,
    retryable: boolean,
    options?: ErrorOptions,
  ) {
    super(message, options); // Error stores message, and cause if options has one
    this.code = code;
    this.retryable = retryable;
  }
}

export class ValidationError extends AppError {
  name = "ValidationError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, "INVALID_INPUT", false, options); // bad input: retrying cannot help
  }
}
