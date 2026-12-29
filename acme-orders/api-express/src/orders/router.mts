// file: acme-orders/api-express/src/orders/router.mts
// The order API as an Express router: the same routes and JSON as createOrderServer
// (Section 4.7.11), over the same OrderStore. Handlers answer directly; no try/catch:
// Express 5 passes a rejected promise to next(err) (Section 5.1.8).
import express from "express";
import type { Request, RequestHandler, Response, Router } from "express";
import { pipeline } from "node:stream/promises";
import { parseSupplierOrder } from "acme-orders";
import type { OrderServerOptions } from "../../../server/src/http/http-server.mts";

const notFound = { error: { code: "NOT_FOUND" } };

// The method that is allowed on the route; any other method lands here (Section 5.1.5).
function notAllowed(allow: string): RequestHandler {
  return (_req, res) => {
    res.set("allow", allow);
    res.status(405).json({ error: { code: "METHOD_NOT_ALLOWED" } });
  };
}

export function ordersRouter(options: OrderServerOptions): Router {
  const { store, exportLines, bodyLimit = 1_048_576 } = options;
  // strict: "/orders/" is not "/orders"; caseSensitive: "/ORDERS" is not "/orders"
  // (Section 5.1.5), as in the Part 04 path switch.
  const router = express.Router({ strict: true, caseSensitive: true });

  router.route("/health")
    .get((_req, res) => void res.status(200).json({ status: "ok" }))
    .all(notAllowed("GET"));

  // Before "/orders/:ref", or ":ref" would capture "export" (Section 5.1.5).
  router.route("/orders/export")
    .get(async (_req: Request, res: Response) => {
      res.status(200).type("application/x-ndjson");
      await pipeline(exportLines(), res);
    })
    .all(notAllowed("GET"));

  router.route("/orders/:ref")
    .get((req, res) => {
      const order = store.get(req.params.ref);
      if (order === undefined) return void res.status(404).json(notFound);
      res.status(200).json(order);
    })
    .all(notAllowed("GET"));

  // The body parser sits on the POST only: the other routes never read a body.
  router.route("/orders")
    .post(express.json({ limit: bodyLimit }), async (req, res) => {
      const body: unknown = req.body;
      const parsed = parseSupplierOrder(body);
      if (!parsed.ok) {
        const { message } = parsed.error;
        return void res.status(400).json({ error: { code: "INVALID_ORDER", message } });
      }
      await store.put(parsed.value);
      res.set("location", `/orders/${encodeURIComponent(parsed.value.ref)}`);
      res.status(201).json({ ref: parsed.value.ref });
    })
    .all(notAllowed("POST"));

  return router;
}
