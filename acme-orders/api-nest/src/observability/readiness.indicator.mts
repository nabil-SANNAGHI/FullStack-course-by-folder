// file: acme-orders/api-nest/src/observability/readiness.indicator.mts
// A Terminus indicator over the SAME readiness that /readyz answers (Section 5.10.3):
// the coordinator's snapshot (state and reasons) is the only source, so the two routes
// cannot disagree. A Terminus v12 indicator returns up() or down(); it never throws.
import { Inject, Injectable } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";
import { READINESS } from "../tokens.mts";

export interface ReadinessSnapshot {
  readonly state: string;
  readonly reasons: readonly string[];
}
export type ReadinessSource = () => Promise<ReadinessSnapshot>;

@Injectable()
export class ReadinessIndicator {
  readonly indicators: HealthIndicatorService;
  readonly source: ReadinessSource;

  constructor(
    indicators: HealthIndicatorService,
    @Inject(READINESS) source: ReadinessSource,
  ) {
    this.indicators = indicators;
    this.source = source;
  }

  async check(key: string) {
    const session = this.indicators.check(key);
    const { state, reasons } = await this.source();
    return reasons.length === 0
      ? session.up({ state }) : session.down({ state, reasons });
  }
}
