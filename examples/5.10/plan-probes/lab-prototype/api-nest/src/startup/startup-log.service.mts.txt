// file: acme-orders/api-nest/src/startup/startup-log.service.mts
// Two lifecycle hooks (Section 5.3.9) that say when the Nest side is up and down.
// The signal is undefined unless enableShutdownHooks asked Nest to listen: under
// startApp the coordinator owns the signals, so the stop row carries null.
import { Inject, Injectable } from "@nestjs/common";
import type { OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import type { Logger } from "../../../server/src/log/logger.mts";
import { LOGGER } from "../tokens.mts";

@Injectable()
export class StartupLog implements OnApplicationBootstrap, OnApplicationShutdown {
  readonly logger: Logger;

  constructor(@Inject(LOGGER) logger: Logger) {
    this.logger = logger;
  }

  onApplicationBootstrap(): void {
    // milliseconds since the process began: loading the code and booting Nest together
    this.logger.info("api-nest ready", { sinceStartMs: Math.round(performance.now()) });
  }

  onApplicationShutdown(signal?: string): void {
    this.logger.info("api-nest stopped", { signal: signal ?? null });
  }
}
