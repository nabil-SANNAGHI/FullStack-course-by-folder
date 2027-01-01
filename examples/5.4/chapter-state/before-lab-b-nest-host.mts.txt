// file: acme-orders/api-nest/src/nest-host.mts
// Nest as the order server of startApp (Section 4.11.12), through the createServer
// option of Section 5.1.12. startApp opens the store, so the app BORROWS it; startApp
// binds the port, so the app is only initialised here (hooks run, nothing listens).
// startApp never calls app.close(): the caller adds close() as an extra step.
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Server } from "node:http";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { AppModule } from "./app.module.mts";
import type { Env } from "./core/core.module.mts";

export interface NestHost {
  createServer(options: OrderServerOptions): Promise<Server>;
  close(): Promise<void>; // runs the shutdown hooks; a second call does nothing
}

export function createNestHost(env: Env): NestHost {
  let app: INestApplication | undefined;
  return {
    async createServer(options) {
      const { logger, store } = options;
      const root = AppModule.register({ env, logger, store });
      const quiet = { logger: false, abortOnError: false } as const;
      const created = await NestFactory.create(root, quiet);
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
