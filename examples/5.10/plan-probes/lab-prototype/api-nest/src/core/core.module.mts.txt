// file: acme-orders/api-nest/src/core/core.module.mts
// The dynamic module of what every feature needs: configuration and the logger.
// Configuration is @nestjs/config now (Section 5.6.2): the host's environment is read by
// three namespace factories (config/namespaces.mts), ConfigModule never reads process.env
// or a file, and CONFIG stays the typed token of Part 04's Config, an alias of the
// "core" namespace, so the features that inject CONFIG do not change.
import { Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { ConfigModule, getConfigToken } from "@nestjs/config";
import { createLogger, stdoutSink } from "../../../server/src/log/logger.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import type { Config } from "../../../server/src/config.mts";
import { namespaces } from "../config/namespaces.mts";
import { NestLogger } from "../observability/nest-logger.mts";
import type { Env } from "../config/namespaces.mts";
import { CONFIG, LOGGER } from "../tokens.mts";

export type { Env };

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
      imports: [ConfigModule.forRoot({
        isGlobal: true, ignoreEnvFile: true, skipProcessEnv: true,
        load: [...namespaces(env)],
      })],
      providers: [
        { provide: CONFIG, useExisting: getConfigToken("core") },
        logger === undefined
          ? {
              provide: LOGGER,
              inject: [CONFIG],
              useFactory: (c: Config) =>
                createLogger({ sink: stdoutSink(), level: c.LOG_LEVEL })
                  .child({ app: "api-nest" }),
            }
          : { provide: LOGGER, useValue: logger.child({ app: "api-nest" }) },
        NestLogger,
      ],
      exports: [CONFIG, LOGGER, NestLogger],
    };
  }
}
