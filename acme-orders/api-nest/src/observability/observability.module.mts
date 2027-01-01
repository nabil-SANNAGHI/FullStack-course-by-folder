// file: acme-orders/api-nest/src/observability/observability.module.mts
// What a production host adds to the app (Chapter 5.10): Terminus with its graceful
// shutdown left OFF (the coordinator's "not ready" step is the one that waits), the
// readiness indicator and the details route. The host passes the readiness source.
import { Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { READINESS } from "../tokens.mts";
import { HealthDetailsController } from "./health-details.controller.mts";
import { ReadinessIndicator } from "./readiness.indicator.mts";
import type { ReadinessSource } from "./readiness.indicator.mts";

export interface ObservabilityOptions {
  readonly readiness: ReadinessSource;
}

@Module({})
export class ObservabilityModule {
  static register(options: ObservabilityOptions): DynamicModule {
    return {
      module: ObservabilityModule,
      imports: [TerminusModule.forRoot({
        errorLogStyle: "json", gracefulShutdownTimeoutMs: 0,
      })],
      controllers: [HealthDetailsController],
      providers: [
        ReadinessIndicator, { provide: READINESS, useValue: options.readiness },
      ],
    };
  }
}
