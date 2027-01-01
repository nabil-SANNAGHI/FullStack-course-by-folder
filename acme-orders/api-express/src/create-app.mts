// file: acme-orders/api-express/src/create-app.mts
// The composition root of the app (Section 5.2.7): the one place that creates the parts
// and connects them, in dependency order. Everything a part needs arrives as a
// parameter, so two apps in one process share nothing. Defaults live here, and the
// input is checked at start (Section 3.11.4): a prefix without a leading slash matches
// nothing and raises no error (Section 5.2.8).
import express from "express";
import type { Express } from "express";
import type { Logger } from "../../server/src/log/logger.mts";
import { errorHandler } from "./errors/error-handler.mts";
import { healthRouter } from "./health/router.mts";
import { accessLog } from "./middleware/access-log.mts";
import { notFound } from "./middleware/not-found.mts";
import { requestContext } from "./middleware/request-context.mts";
import { createOrdersController } from "./orders/controller.mts";
import type { OrderRepository } from "./orders/repository.mts";
import { ordersRouter } from "./orders/router.mts";
import { createOrderService } from "./orders/service.mts";

export interface AppDeps {
  readonly repository: OrderRepository;
  readonly logger: Logger;
  readonly bodyLimit?: number | undefined; // default 1 MiB
  readonly prefix?: string | undefined; // default "": no prefix; else "/v1", "/api/v1"
}

// "" and "/" mean no prefix; otherwise one or more "/segment" and no trailing slash.
const PREFIX = /^(\/[\w.-]+)*$/;

export function createApp(deps: AppDeps): Express {
  const { repository, logger, bodyLimit = 1_048_576, prefix = "" } = deps;
  if (prefix !== "/" && !PREFIX.test(prefix)) {
    throw new RangeError(`prefix must be "" or start with "/", got "${prefix}"`);
  }
  const app = express();
  app.disable("x-powered-by");
  app.set("etag", false);
  // The mount path of app.use is matched with this setting; the routers carry their own
  // strict and caseSensitive options, which app-level strict routing does not reach.
  app.enable("case sensitive routing");
  const controller = createOrdersController(createOrderService(repository));
  app.use(requestContext());
  app.use(accessLog(logger));
  app.use(healthRouter());
  app.use(prefix, ordersRouter(controller, { bodyLimit }));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
