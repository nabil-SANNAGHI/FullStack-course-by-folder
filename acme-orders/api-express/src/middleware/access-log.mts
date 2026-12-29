// file: acme-orders/api-express/src/middleware/access-log.mts
// One "access" line per request, written when the response closes, the way
// createOrderServer writes it, plus the route's path pattern: a label with few values,
// where the URL would have one value per order. The close listener is bound to the
// context of this moment, since a listener runs in its emitter's context (Section 5.1.8).
import type { NextFunction, Request, RequestHandler, Response } from "express";
import {
  bindContext,
  requireContext,
} from "../../../server/src/context/request-context.mts";
import type { Logger } from "../../../server/src/log/logger.mts";

export function accessLog(logger: Logger): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const log = logger.child({ tenantId: requireContext().tenantId });
    res.on("close", bindContext(() => {
      const route: unknown = req.route?.path; // undefined when no route matched
      log.info("access", { method: req.method, status: res.statusCode, route });
    }));
    next();
  };
}
