// file: acme-orders/api-express/src/app.mts
// The adapter of Section 5.1.12: the options of the Part 04 server (a store, the export
// stream, a body limit, a logger) become the dependencies of createApp. So
// createExpressServer, serve-express.mts and the seam of startApp are as they were:
// startApp is the process's root, createApp the app's (Section 5.2.7).
import type { Express } from "express";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { silentLogger } from "../../server/src/log/logger.mts";
import { createApp } from "./create-app.mts";
import { storeRepository } from "./orders/repository.mts";

export function createExpressApp(options: OrderServerOptions): Express {
  return createApp({
    repository: storeRepository(options.store, options.exportLines),
    logger: options.logger ?? silentLogger,
    bodyLimit: options.bodyLimit,
  });
}
