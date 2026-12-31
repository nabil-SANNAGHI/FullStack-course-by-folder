// file: examples/5.7/driver-errors.mts
// Error mapping at the adapter: a driver's failure leaves the SQL adapter as an AppError
// (Section 1.7.2) with a fixed message; the driver's own error rides along as `cause`.
import { AppError } from "../../acme-orders/src/index.mts";
import type { OrderRepository } from "./order-repository.mts";

interface DriverError extends Error {
  readonly code?: unknown;
  readonly errcode?: unknown;
}

// SQLite's primary result code for a constraint is 19; the extended codes keep it in
// the low byte (the run prints them).
const isConstraint = (e: DriverError): boolean =>
  typeof e.errcode === "number" && (e.errcode & 0xff) === 19;

export function toDataError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error && isConstraint(error)) {
    return new AppError("INVALID_INPUT", "the order breaks a storage rule",
      { cause: error });
  }
  return new AppError("SAVE_FAILED", "", { cause: error }); // a 5xx shows no message
}

// The same repository, with every failure translated before it leaves the adapter.
export function mapDriverErrors(inner: OrderRepository): OrderRepository {
  const guard = <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      try { return await fn(...args); } catch (error) { throw toDataError(error); }
    };
  return {
    get: guard(inner.get), put: guard(inner.put), putAll: guard(inner.putAll),
    list: guard(inner.list), exportLines: inner.exportLines,
  };
}
