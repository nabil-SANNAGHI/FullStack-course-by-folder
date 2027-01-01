// file: examples/5.10/terminus-cut.mts
// A cut copy of two lab pieces (Section 5.10.3). `ReadinessIndicator` asks ONE source,
// the Snapshot of the Part 04 `Health` (acme-orders/server/src/http/probes.mts, Section
// 4.11.6): state and the names of failing checks. `HealthDetailsController` runs it
// through Terminus and keeps Terminus's own 503 body. The lab adds `@Roles(["staff"])`,
// the 405 for other methods and the token from `tokens.mts`; Lab A (Section 5.10.11)
// keeps the rest.
import {
  Controller, Get, Inject, Injectable, Res, ServiceUnavailableException,
} from "@nestjs/common";
import {
  HealthCheck, HealthCheckService, HealthIndicatorService,
} from "@nestjs/terminus";
import type { HealthCheckResult } from "@nestjs/terminus";
import type { Response } from "express";

export interface Snapshot {
  readonly state: string;
  readonly reasons: readonly string[];
}
export type ReadinessSource = () => Promise<Snapshot>;
export const READINESS = Symbol("READINESS");

@Injectable()
export class ReadinessIndicator {
  private readonly indicators: HealthIndicatorService;
  private readonly source: ReadinessSource;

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
    if (reasons.length === 0) return session.up({ state });
    return session.down({ state, reasons });
  }
}

@Controller("health/details")
export class HealthDetailsController {
  private readonly health: HealthCheckService;
  private readonly readiness: ReadinessIndicator;

  constructor(health: HealthCheckService, readiness: ReadinessIndicator) {
    this.health = health;
    this.readiness = readiness;
  }

  @Get()
  @HealthCheck()
  async details(@Res({ passthrough: true }) res: Response): Promise<HealthCheckResult> {
    try {
      return await this.health.check([() => this.readiness.check("readiness")]);
    } catch (error) {
      if (!(error instanceof ServiceUnavailableException)) throw error;
      res.status(503);
      return error.getResponse() as HealthCheckResult;
    }
  }
}
