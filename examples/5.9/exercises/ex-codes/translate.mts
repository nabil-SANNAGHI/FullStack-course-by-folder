// file: examples/5.9/exercises/ex-codes/translate.mts
// Exercise: map the codes of a reply (Section 5.9.5). Edit `TABLE` and `translate`
// until `node examples/5.9/exercises/ex-codes/check-codes.mts` passes.
export type Code = "INVALID_INPUT" | "NOT_FOUND" | "CONFLICT" | "SUPPLIER_UNAVAILABLE";

// A cut copy of AppError (Section 1.7.2), as in examples/5.9/errors.mts.
export class AppError extends Error {
  override name = "AppError";
  readonly code: Code;
  readonly retryable: boolean;
  constructor(code: Code, message: string, retryable = false) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

// TODO: fill the table: INVALID_INPUT, NOT_FOUND and CONFLICT are not retryable,
// SUPPLIER_UNAVAILABLE is. Keep a Map: a wire code such as "constructor" must find
// nothing.
const TABLE = new Map<string, { code: Code; retryable: boolean }>();

export function translate(error: unknown): unknown {
  if (error instanceof AppError) return error;
  // TODO: a wire object whose string `code` is in TABLE becomes an AppError with the
  // table's code and retryable (the wire's own `retryable` is ignored) and the wire's
  // `message` when it is a string, else the code. Not in the table: go on.
  void TABLE;
  if (error instanceof Error && error.message.includes("ECONNREFUSED")) {
    return new AppError("SUPPLIER_UNAVAILABLE", "the service is down", true);
  }
  return error; // anything else is a bug: the caller rethrows it
}
