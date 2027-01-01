// file: examples/5.3/solutions/ex-clock/clock.mts
// Solution of examples/5.3/exercises/ex-clock/clock.mts.
import { ConfigurableModuleBuilder, Inject, Injectable, Module } from "@nestjs/common";

export interface ClockOptions {
  readonly fixed?: string;
}

const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<ClockOptions>().setClassMethodName("forRoot").build();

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

@Module({ providers: [ClockService], exports: [ClockService] })
export class ClockModule extends ConfigurableModuleClass {}

// Two features register the module with different options.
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
