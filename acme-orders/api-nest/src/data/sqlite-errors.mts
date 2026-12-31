// file: acme-orders/api-nest/src/data/sqlite-errors.mts
// Error mapping at the adapter (Section 5.7.9): a driver's error never leaves it. A
// broken storage rule is the caller's INVALID_INPUT with fixed text; anything else is
// SAVE_FAILED with no message, as a 5xx shows none. The driver's error rides along as
// `cause`: the log keeps it, the client never sees it.
import { AppError } from "acme-orders";

interface DriverError extends Error {
  readonly errcode?: unknown;
}

// SQLite's primary result code of a constraint failure is 19; the extended codes
// (275 CHECK, 1299 NOT NULL, 2067 UNIQUE) keep it in the low byte.
const isConstraint = (e: DriverError): boolean =>
  typeof e.errcode === "number" && (e.errcode & 0xff) === 19;

export function toDataError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error && isConstraint(error)) {
    return new AppError("INVALID_INPUT", "the order breaks a storage rule",
      { cause: error });
  }
  return new AppError("SAVE_FAILED", "", { cause: error });
}

// Runs a driver call and translates what it throws.
export function guarded<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    throw toDataError(error);
  }
}
