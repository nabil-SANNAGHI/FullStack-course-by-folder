// file: acme-orders/api-express/src/middleware/declared-length.mts
// Answers a body whose Content-Length is over the limit before the parser reads it.
// Without it, body-parser waits for the whole body before it reports the error
// (Section 5.2.3); this is the rule of readBody in the Part 04 server. A missing or
// unreadable header is passed on: the parser still counts the bytes it receives.
import type { RequestHandler } from "express";
import { HttpError } from "../../../server/src/http/body.mts";

export function declaredLength(limit: number): RequestHandler {
  return (req, _res, next) => {
    const declared = Number(req.headers["content-length"]); // NaN when absent
    if (declared > limit) {
      return next(new HttpError(413, "BODY_TOO_LARGE", `body over ${limit} bytes`));
    }
    next();
  };
}
