// file: acme-orders/api-express/src/middleware/not-allowed.mts
// The method that is allowed on a route; any other method lands here (Section 5.1.5).
import type { RequestHandler } from "express";

export function notAllowed(allow: string): RequestHandler {
  return (_req, res) => {
    res.set("allow", allow);
    res.status(405).json({ error: { code: "METHOD_NOT_ALLOWED" } });
  };
}
