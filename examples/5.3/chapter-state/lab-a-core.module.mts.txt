// file: acme-orders/api-nest/src/core/core.module.mts
// The static module of what every feature needs: configuration and the logger. A
// module that imports CoreModule may inject CONFIG and LOGGER (Section 5.3.6).
import { Module } from "@nestjs/common";
import { configProvider } from "../config/config.provider.mts";
import { loggerProvider } from "../log/logger.provider.mts";
import { CONFIG, LOGGER } from "../tokens.mts";

@Module({
  providers: [configProvider(), loggerProvider()],
  exports: [CONFIG, LOGGER],
})
export class CoreModule {}
