// file: acme-orders/api-express/src/app.mts
// The Express application: the order router and two settings that make the headers
// match the Part 04 server's (no x-powered-by, no etag). Lab B adds the middleware.
import express from "express";
import type { Express } from "express";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { ordersRouter } from "./orders/router.mts";

export function createExpressApp(options: OrderServerOptions): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("etag", false);
  app.use(ordersRouter(options));
  return app;
}
