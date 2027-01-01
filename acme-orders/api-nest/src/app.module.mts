// file: acme-orders/api-nest/src/app.module.mts
// The root module is dynamic: whoever hosts the app passes the environment, and may
// pass its logger and an order store it owns (Section 5.3.7).
import { Inject, Module, RequestMethod } from "@nestjs/common";
import type { DynamicModule, MiddlewareConsumer, NestModule } from "@nestjs/common";
import express from "express";
import { declaredLength } from "../../api-express/src/middleware/declared-length.mts";
import { requestContext } from "../../api-express/src/middleware/request-context.mts";
import type { Logger } from "../../server/src/log/logger.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "./core/core.module.mts";
import type { Env } from "./core/core.module.mts";
import { DataModule } from "./data/data.module.mts";
import type { AdapterName } from "./data/data.module.mts";
import { HealthModule } from "./health/health.module.mts";
import { JobsModule } from "./jobs/jobs.module.mts";
import type { JobsOptions } from "./jobs/jobs.module.mts";
import { ObservabilityModule } from "./observability/observability.module.mts";
import type { ObservabilityOptions } from "./observability/observability.module.mts";
import { OrdersModule } from "./orders/orders.module.mts";
import { PipelineModule } from "./pipeline/pipeline.module.mts";
import { QuotesModule } from "./quote/quote.modules.mts";
import type { QuotesOptions } from "./quote/quote.modules.mts";
import { StartupLog } from "./startup/startup-log.service.mts";
import { StoreModule } from "./store/store.module.mts";
import type { ExportLines } from "./store/store.module.mts";
import { BODY_LIMIT } from "./tokens.mts";

export interface AppOptions {
  readonly env: Env;
  readonly logger?: Logger;
  readonly store?: OrderStore; // borrowed: the host closes it
  readonly exportLines?: ExportLines; // how the host reads that store's log back
  readonly bodyLimit?: number; // bytes; the default is 1 MiB
  readonly adapter?: AdapterName; // where orders live; "file" by default (Section 5.7.3)
  readonly sqliteFile?: string; // adapter "sqlite": a path, or ":memory:"
  readonly jobs?: JobsOptions; // given: a queue, a lock and a schedule (Chapter 5.8)
  readonly quotes?: QuotesOptions; // given: clients of the quote and audit services
  // given: Terminus and GET /health/details
  readonly observability?: ObservabilityOptions;
}

@Module({})
export class AppModule implements NestModule {
  readonly bodyLimit: number;

  constructor(@Inject(BODY_LIMIT) bodyLimit: number) {
    this.bodyLimit = bodyLimit;
  }

  // Middleware runs before the guards (Section 5.5.2). The request id and context see
  // every path, even an unknown one; the body is read for POST /orders, the batch,
  // POST /imports and POST /quotes.
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(requestContext()).forRoutes("{*splat}");
    consumer
      .apply(declaredLength(this.bodyLimit), express.json({ limit: this.bodyLimit }))
      .forRoutes(
        { path: "orders", method: RequestMethod.POST },
        { path: "orders/batch", method: RequestMethod.POST },
        { path: "imports", method: RequestMethod.POST },
        { path: "quotes", method: RequestMethod.POST },
      );
  }

  static register(options: AppOptions): DynamicModule {
    const { env, logger, store, exportLines, bodyLimit = 1_048_576 } = options;
    const { adapter = "file", sqliteFile, jobs, quotes, observability } = options;
    return {
      module: AppModule,
      imports: [
        CoreModule.forRoot({ env, logger }),
        // the order store exists only for the file adapter
        ...(adapter === "file" ? [StoreModule.forRoot({ store, exportLines })] : []),
        DataModule.register({ adapter, filename: sqliteFile }),
        OrdersModule,
        // without the option there is no queue and no schedule: the 5.7 app, unchanged
        ...(jobs === undefined ? [] : [JobsModule.register(jobs)]),
        // without the option the app calls no other process: the 5.8 app, unchanged
        ...(quotes === undefined ? [] : [QuotesModule.register(quotes)]),
        // without the option there is no Terminus and no details route: the 5.9 app
        ...(observability === undefined
          ? [] : [ObservabilityModule.register(observability)]),
        HealthModule,
        PipelineModule,
      ],
      providers: [StartupLog, { provide: BODY_LIMIT, useValue: bodyLimit }],
    };
  }
}
