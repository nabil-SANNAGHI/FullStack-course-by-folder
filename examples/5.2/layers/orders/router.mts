// file: examples/5.2/layers/orders/router.mts
// The route: paths and middleware order only.
import express from "express";
import { validate } from "../../validate-cut.mts";
import * as controller from "./controller.mts";
import { newOrder } from "./schemas.mts";

export const ordersRouter = express.Router();

ordersRouter.post("/orders", validate({ body: newOrder }, { body: "INVALID_ORDER" }),
  controller.place);
ordersRouter.get("/orders/:ref", controller.show);
