// file: acme-orders/api-express/src/middleware/request-context.mts
// The first layer: one request context per request (Section 4.7.10), around every
// later layer and handler. The rule is the one in createOrderServer (Section 4.7.11),
// copied on purpose: the id is a log field, so only a short, plain one is accepted.
import { randomUUID } from "node:crypto";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { withContext } from "../../../server/src/context/request-context.mts";

const SAFE_ID = /^[\w.-]{1,64}$/;
const safe = (value: string | undefined): string | undefined =>
  value !== undefined && SAFE_ID.test(value) ? value : undefined;

export function requestContext(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = safe(req.get("x-request-id")) ?? randomUUID();
    const tenantId = safe(req.get("x-tenant-id")) ?? "unknown";
    res.set("x-request-id", requestId);
    // run, not enterWith: everything next() starts, now or after an await, sees it.
    withContext({ requestId, tenantId }, () => next());
  };
}
