// file: examples/5.2/solutions/ex-v2/versions.mts
// Solution of exercise 4 (Sections 5.2.8, 5.2.12): the version is a router and a
// response shape; the service is the same object, so a rule has one home. v2 reuses
// listQuery, so a bad limit or cursor is the same 400 INVALID_QUERY.
import express from "express";
import type { Express, Router } from "express";
import {
  createOrdersController,
  errorHandler,
  listQuery,
  notFound,
  ordersRouter,
  validate,
} from "../../exercises/lab.mts";
import type { Logger, OrderService } from "../../exercises/lab.mts";


export function v2Router(service: OrderService): Router {
  const router = express.Router({ strict: true, caseSensitive: true });
  router.get("/orders", validate({ query: listQuery }), async (req, res) => {
    const { limit, cursor } = req.query;
    const page = await service.list({ limit, cursor });
    res.status(200).json({ data: page.items, next: page.next ?? null });
  });
  return router;
}

export function buildVersions(service: OrderService, logger: Logger): Express {
  const app = express();
  app.use("/v1", ordersRouter(createOrdersController(service), { bodyLimit: 1024 }));
  app.use("/v2", v2Router(service));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
