// file: examples/5.2/exercises/ex-v2/versions.mts
// Exercise 4 (Sections 5.2.8, 5.2.12): a second version beside the first, over ONE
// service. v2Router(service) answers GET /orders with { data, next }: `data` is the
// page's items, `next` the cursor or null on the last page; the query is checked by
// the same listQuery as v1, and paths match as in v1 (strict and case sensitive).
// Mount it at /v2 in buildVersions. /v1 keeps its shape ({ items, next? }). Today
// /v2 is a 404.
import express from "express";
import type { Express, Router } from "express";
import { createOrdersController, errorHandler, notFound, ordersRouter } from "../lab.mts";
import type { Logger, OrderService } from "../lab.mts";

export function v2Router(service: OrderService): Router {
  void service;
  return express.Router();
}

export function buildVersions(service: OrderService, logger: Logger): Express {
  const app = express();
  app.use("/v1", ordersRouter(createOrdersController(service), { bodyLimit: 1024 }));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
