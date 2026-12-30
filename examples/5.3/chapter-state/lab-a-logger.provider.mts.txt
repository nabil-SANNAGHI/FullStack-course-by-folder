// file: acme-orders/api-nest/src/log/logger.provider.mts
// LOGGER is the Part 04 logger at the configured level, with `app: "api-nest"` on every
// row. `inject: [CONFIG]` hands the factory the value CONFIG built.
import type { Provider } from "@nestjs/common";
import { createLogger, stdoutSink } from "../../../server/src/log/logger.mts";
import type { Sink } from "../../../server/src/log/logger.mts";
import type { Config } from "../../../server/src/config.mts";
import { CONFIG, LOGGER } from "../tokens.mts";

export function loggerProvider(sink: Sink = stdoutSink()): Provider {
  return {
    provide: LOGGER,
    inject: [CONFIG],
    useFactory: (config: Config) =>
      createLogger({ sink, level: config.LOG_LEVEL }).child({ app: "api-nest" }),
  };
}
