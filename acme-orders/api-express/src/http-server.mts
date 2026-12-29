// file: acme-orders/api-express/src/http-server.mts
// The Express server: Node's own server, with the four options of createOrderServer
// (Section 4.7.6) and the same defaults, and the Express app as its request listener.
// An Express app is a listener, so withProbes and drainServer need no change.
import http from "node:http";
import type { Server } from "node:http";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { createExpressApp } from "./app.mts";

export function createExpressServer(options: OrderServerOptions): Server {
  return http.createServer(
    {
      headersTimeout: options.headersTimeout ?? 60_000,
      requestTimeout: options.requestTimeout ?? 300_000,
      keepAliveTimeout: options.keepAliveTimeout ?? 5_000,
      connectionsCheckingInterval: options.checkIntervalMs ?? 30_000,
    },
    createExpressApp(options),
  );
}
