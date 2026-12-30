// file: examples/5.3/exercises/ex-clock/clock.mts
// Exercise: a configurable module registered twice (Section 5.3.7).
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule } from "@nestjs/common";

export interface ClockOptions {
  readonly fixed?: string;
}

// 1. Replace this stub: build ClockModule with ConfigurableModuleBuilder<ClockOptions>
//    so that it has forRoot and forRootAsync and an options token; ClockService must be
//    provided and exported. The stub only keeps this file compiling.
export const MODULE_OPTIONS_TOKEN = Symbol("MODULE_OPTIONS_TOKEN");

@Injectable()
export class ClockService {
  readonly options: ClockOptions;
  constructor(@Inject(MODULE_OPTIONS_TOKEN) options: ClockOptions) {
    this.options = options;
  }
  now(): string {
    return this.options.fixed ?? new Date().toISOString();
  }
}

@Module({})
export class ClockModule {
  static forRoot(_options: ClockOptions): DynamicModule {
    return { module: ClockModule };
  }
  static forRootAsync(_options: {
    useFactory: () => Promise<ClockOptions> | ClockOptions;
  }): DynamicModule {
    return { module: ClockModule };
  }
}

// 2. Given: two features register the module with different options.
@Injectable()
export class ReceiptService {
  readonly clock: ClockService;
  constructor(clock: ClockService) {
    this.clock = clock;
  }
}

@Module({
  imports: [ClockModule.forRoot({ fixed: "2026-01-01" })],
  providers: [ReceiptService],
})
export class ReceiptsModule {}

@Injectable()
export class AuditService {
  readonly clock: ClockService;
  constructor(clock: ClockService) {
    this.clock = clock;
  }
}

@Module({
  imports: [
    ClockModule.forRootAsync({ useFactory: async () => ({ fixed: "2027-02-02" }) }),
  ],
  providers: [AuditService],
})
export class AuditModule {}

@Module({ imports: [ReceiptsModule, AuditModule] })
export class AppModule {}
