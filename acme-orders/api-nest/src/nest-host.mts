// file: acme-orders/api-nest/src/nest-host.mts
// Nest as the order server of startApp (Section 4.11.12), through the createServer
// option of Section 5.1.12. startApp opens the store, so the app BORROWS it; startApp
// binds the port, so the app is only initialised here (hooks run, nothing listens).
// startApp never calls app.close(): the caller adds close() as an extra step.
// The Express settings (Section 5.4.12) live on an `express()` that is built here and
// handed to the adapter: a setting made after `create` would not reach the routes.
// Nest's own body parser is off: AppModule mounts the JSON parser on POST /orders only
// (Section 5.5.12), so a wrong method is a 405 before any body is read.
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import express from "express";
import type { Server } from "node:http";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import type { Health } from "../../server/src/http/probes.mts";
import { AppModule } from "./app.module.mts";
import type { Env } from "./core/core.module.mts";
import { NestLogger } from "./observability/nest-logger.mts";

export interface NestHost {
  createServer(options: OrderServerOptions): Promise<Server>;
  attach(health: Pick<Health, "snapshot">): void; // startApp's Health, once it exists
  close(): Promise<void>; // runs the shutdown hooks; a second call does nothing
}

export function createNestHost(env: Env): NestHost {
  let app: INestApplication | undefined;
  // startApp makes its Health after it has made the server, so the details route reads
  // it through this box: "starting" until the host attaches the real one.
  let health: Pick<Health, "snapshot"> | undefined;
  const readiness = async () =>
    health?.snapshot() ?? { state: "starting", reasons: ["starting"] };
  return {
    attach(attached) {
      health = attached;
    },
    async createServer(options) {
      const { logger, store, exportLines, bodyLimit = 1_048_576 } = options;
      const root = AppModule.register({
        env, logger, store, exportLines, bodyLimit, observability: { readiness },
      });
      const settings = express();
      settings.disable("x-powered-by");
      settings.set("etag", false);
      settings.enable("case sensitive routing");
      settings.enable("strict routing");
      // bufferLogs holds what Nest writes while the container is built; the logger is a
      // provider of that container, so it is installed once the container exists
      const quiet = { bufferLogs: true, abortOnError: false, bodyParser: false } as const;
      const created = await NestFactory.create(root, new ExpressAdapter(settings), quiet);
      created.useLogger(created.get(NestLogger));
      await created.init();
      app = created;
      const server: Server = created.getHttpAdapter().getHttpServer();
      const { headersTimeout, requestTimeout, keepAliveTimeout } = options;
      if (headersTimeout !== undefined) server.headersTimeout = headersTimeout;
      if (requestTimeout !== undefined) server.requestTimeout = requestTimeout;
      if (keepAliveTimeout !== undefined) server.keepAliveTimeout = keepAliveTimeout;
      return server;
    },
    async close() {
      const open = app;
      app = undefined;
      await open?.close();
    },
  };
}
