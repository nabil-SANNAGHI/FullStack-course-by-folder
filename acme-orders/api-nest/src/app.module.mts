// file: acme-orders/api-nest/src/app.module.mts
// The root module is dynamic: whoever hosts the app passes the environment, and may
// pass its logger and an order store it owns (Section 5.3.7).
import { Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import type { Logger } from "../../server/src/log/logger.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "./core/core.module.mts";
import type { Env } from "./core/core.module.mts";
import { HealthModule } from "./health/health.module.mts";
import { OrdersModule } from "./orders/orders.module.mts";
import { PipelineModule } from "./pipeline/pipeline.module.mts";
import { StartupLog } from "./startup/startup-log.service.mts";
import { StoreModule } from "./store/store.module.mts";
import type { ExportLines } from "./store/store.module.mts";

export interface AppOptions {
  readonly env: Env;
  readonly logger?: Logger;
  readonly store?: OrderStore; // borrowed: the host closes it
  readonly exportLines?: ExportLines; // how the host reads that store's log back
}

@Module({})
export class AppModule {
  static register(options: AppOptions): DynamicModule {
    const { env, logger, store, exportLines } = options;
    return {
      module: AppModule,
      imports: [
        CoreModule.forRoot({ env, logger }),
        StoreModule.forRoot({ store, exportLines }),
        OrdersModule,
        HealthModule,
        PipelineModule,
      ],
      providers: [StartupLog],
    };
  }
}
