// file: examples/5.9/solutions/ex-codes/translate.mts
// Solution of examples/5.9/exercises/ex-codes/translate.mts: what arrives from the
// service becomes an AppError from a table (Section 5.9.5).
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

// The codes that may cross, and what each means to a caller. A Map, not an object:
// a code named "constructor" or "__proto__" is in no Map.
const TABLE = new Map<string, { code: Code; retryable: boolean }>([
  ["INVALID_INPUT", { code: "INVALID_INPUT", retryable: false }],
  ["NOT_FOUND", { code: "NOT_FOUND", retryable: false }],
  ["CONFLICT", { code: "CONFLICT", retryable: false }],
  ["SUPPLIER_UNAVAILABLE", { code: "SUPPLIER_UNAVAILABLE", retryable: true }],
]);

export function translate(error: unknown): unknown {
  if (error instanceof AppError) return error;
  const wire = error as { code?: unknown; message?: unknown } | null;
  const entry = typeof wire?.code === "string" ? TABLE.get(wire.code) : undefined;
  if (entry !== undefined) {
    const text = typeof wire?.message === "string" ? wire.message : entry.code;
    return new AppError(entry.code, text, entry.retryable);
  }
  if (error instanceof Error && error.message.includes("ECONNREFUSED")) {
    return new AppError("SUPPLIER_UNAVAILABLE", "the service is down", true);
  }
  return error; // anything else is a bug: the caller rethrows it
}
