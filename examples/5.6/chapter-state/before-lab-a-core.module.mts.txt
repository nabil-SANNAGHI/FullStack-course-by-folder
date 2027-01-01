// file: acme-orders/api-nest/src/core/core.module.mts
// The dynamic module of what every feature needs: configuration and the logger. The
// caller passes the environment in (Section 5.3.7), so a test never touches
// process.env, and the module is global: the features that inject CONFIG and LOGGER
// import nothing (Section 5.3.6). A bad variable stops compile() or create() with a
// ConfigError that names it and never its value (Section 4.8.3).
import { Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { loadConfig } from "../../../server/src/config.mts";
import type { Config } from "../../../server/src/config.mts";
import { createLogger, stdoutSink } from "../../../server/src/log/logger.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { CONFIG, LOGGER } from "../tokens.mts";

export type Env = Readonly<Record<string, string | undefined>>;

export interface CoreOptions {
  readonly env: Env;
  readonly logger?: Logger; // the host's logger; absent: one on stdout at LOG_LEVEL
}

@Module({})
export class CoreModule {
  static forRoot(options: CoreOptions): DynamicModule {
    const { env, logger } = options;
    return {
      module: CoreModule,
      global: true,
      providers: [
        { provide: CONFIG, useFactory: () => loadConfig(env) },
        logger === undefined
          ? {
              provide: LOGGER,
              inject: [CONFIG],
              useFactory: (config: Config) =>
                createLogger({ sink: stdoutSink(), level: config.LOG_LEVEL })
                  .child({ app: "api-nest" }),
            }
          : { provide: LOGGER, useValue: logger.child({ app: "api-nest" }) },
      ],
      exports: [CONFIG, LOGGER],
    };
  }
}
