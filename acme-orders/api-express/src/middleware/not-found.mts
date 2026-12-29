// file: acme-orders/api-express/src/middleware/not-found.mts
// The last layer: a request no route answered gets the JSON 404 of the Part 04 server.
import type { Request, RequestHandler, Response } from "express";

export const notFound: RequestHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ error: { code: "NOT_FOUND" } });
};
