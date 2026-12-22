// file: examples/4.8/broken/unmapped-code.mts
// Mutant: a fifth ErrorCode member with no entry in the table. Must not compile.
import type { ErrorCode } from "../../../acme-orders/src/lib/errors.mts";

type Mutant = ErrorCode | "PAYMENT_DECLINED"; // the new core code

export const STATUS_BY_CODE = {
  INVALID_INPUT: 400,
  SUPPLIER_UNAVAILABLE: 503,
  SAVE_FAILED: 500,
  IMPORT_STOPPED: 500,
} as const satisfies Record<Mutant, number>;
