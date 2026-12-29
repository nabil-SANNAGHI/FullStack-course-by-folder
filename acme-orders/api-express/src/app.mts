// file: acme-orders/api-express/src/app.mts
// The Express application: two settings that make the headers match the Part 04
// server's (no x-powered-by, no etag), then the layers in the order a request meets
// them: context, access log, the order router, the 404 for everything else, and last
// the error layer, which a failure in any layer before it reaches (Section 5.2.2).
import express from "express";
import type { Express } from "express";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { silentLogger } from "../../server/src/log/logger.mts";
import { errorHandler } from "./errors/error-handler.mts";
import { accessLog } from "./middleware/access-log.mts";
import { notFound } from "./middleware/not-found.mts";
import { requestContext } from "./middleware/request-context.mts";
import { ordersRouter } from "./orders/router.mts";

export function createExpressApp(options: OrderServerOptions): Express {
  const logger = options.logger ?? silentLogger;
  const app = express();
  app.disable("x-powered-by");
  app.set("etag", false);
  app.use(requestContext());
  app.use(accessLog(logger));
  app.use(ordersRouter(options));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
