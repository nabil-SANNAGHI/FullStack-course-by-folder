// file: acme-orders/api-express/src/orders/router.mts
// The order API as an Express router: paths, method tables and the order of the
// middleware, and nothing else; every handler is the controller's. The same routes
// and JSON as createOrderServer (Section 4.7.11), plus GET /orders (Section 5.2.11).
// Handlers answer directly; no try/catch: Express 5 passes a rejected promise to
// next(err) (Section 5.1.8), and the error layer of create-app.mts answers it.
import express from "express";
import type { Router } from "express";
import { declaredLength } from "../middleware/declared-length.mts";
import { notAllowed } from "../middleware/not-allowed.mts";
import { validate } from "../validation/validate.mts";
import type { OrdersController } from "./controller.mts";
import { listQuery, orderBody } from "./schemas.mts";

export function ordersRouter(
  controller: OrdersController,
  { bodyLimit }: { bodyLimit: number },
): Router {
  // strict: "/orders/" is not "/orders"; caseSensitive: "/ORDERS" is not "/orders"
  // (Section 5.1.5), as in the Part 04 path switch.
  const router = express.Router({ strict: true, caseSensitive: true });

  // Before "/orders/:ref", or ":ref" would capture "export" (Section 5.1.5).
  router.route("/orders/export")
    .get(controller.export)
    .all(notAllowed("GET"));

  router.route("/orders/:ref")
    .get(controller.get)
    .all(notAllowed("GET"));

  // The guard, the parser and validate sit on the POST only, in that order: the
  // guard answers a declared size first, the parser reads, validate checks the body.
  router.route("/orders")
    .get(validate({ query: listQuery }), controller.list)
    .post(
      declaredLength(bodyLimit),
      express.json({ limit: bodyLimit }),
      validate({ body: orderBody }, { body: "INVALID_ORDER" }),
      controller.create,
    )
    .all(notAllowed("GET, POST"));

  return router;
}
