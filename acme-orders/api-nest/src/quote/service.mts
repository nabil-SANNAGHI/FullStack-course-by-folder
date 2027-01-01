// file: acme-orders/api-nest/src/quote/service.mts
// Starts the quote and audit service as a microservice on TCP. Port 0 means "any free
// port": the caller reads the address back (it is the loopback address: the port has
// no authentication, Section 5.9.8) and hands the port to the clients.
import type { AddressInfo, Server } from "node:net";
import { Global, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Transport } from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import type { Logger } from "../../../server/src/log/logger.mts";
import { AuditLog } from "../audit/audit-log.mts";
import { LOGGER } from "../tokens.mts";
import { ServiceModule } from "./quote.modules.mts";

export interface RunningService {
  readonly host: string;
  readonly port: number;
  readonly audit: AuditLog;
  close(): Promise<void>;
}

export async function startService(
  logger: Logger,
  options: { readonly port?: number; readonly gracefulShutdown?: boolean } = {},
): Promise<RunningService> {
  @Global()
  @Module({ providers: [{ provide: LOGGER, useValue: logger }], exports: [LOGGER] })
  class LoggerModule {}
  @Module({ imports: [LoggerModule, ServiceModule] })
  class Root {}
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(Root, {
    transport: Transport.TCP,
    options: {
      host: "127.0.0.1",
      port: options.port ?? 0,
      gracefulShutdown: options.gracefulShutdown ?? false,
    },
    logger: false,
  });
  await app.listen();
  const { address, port } = app.unwrap<Server>().address() as AddressInfo;
  return {
    host: address,
    port,
    audit: app.get(AuditLog, { strict: false }),
    close: () => app.close(),
  };
}
