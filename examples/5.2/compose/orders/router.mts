// file: examples/5.2/compose/orders/router.mts
// The route of Section 5.2.6, built from the controller it is given.
import express from "express";
import type { Router } from "express";
import { validate } from "../../validate-cut.mts";
import { newOrder } from "../../layers/orders/schemas.mts";
import type { Controller } from "./controller.mts";

export function createOrdersRouter(controller: Controller): Router {
  const router = express.Router();
  router.post("/orders", validate({ body: newOrder }, { body: "INVALID_ORDER" }),
    controller.place);
  router.get("/orders/:ref", controller.show);
  return router;
}
