// file: examples/4.8/broken/direct-index.mts
// Probe: index the table with `error.code` straight after `instanceof AppError`.
import { AppError } from "../../../acme-orders/src/lib/errors.mts";
import { STATUS_BY_CODE } from "../error-mapping.mts";

export function statusOf(error: unknown): number {
  if (error instanceof AppError) return STATUS_BY_CODE[error.code];
  return 500;
}
