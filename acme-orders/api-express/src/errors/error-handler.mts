// file: acme-orders/api-express/src/errors/error-handler.mts
// The error layer: the one place an Express request is answered after a failure. It has
// four parameters, which is how Express tells it from a plain layer (Section 5.2.2),
// and it calls the Part 04 handleError unchanged: same mapping, same log rows, same
// JSON. It reads no NODE_ENV: what a client may be told is decided in mapError.
import type { ErrorRequestHandler } from "express";
import { getContext } from "../../../server/src/context/request-context.mts";
import { handleError } from "../../../server/src/http/error-handler.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { toKnownError } from "./known-errors.mts";

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _req, res, _next) => {
    const tenantId = getContext()?.tenantId ?? "unknown";
    handleError(res, toKnownError(error), logger.child({ tenantId }));
  };
}
