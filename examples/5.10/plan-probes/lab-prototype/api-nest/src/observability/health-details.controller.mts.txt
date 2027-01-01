// file: acme-orders/api-nest/src/observability/health-details.controller.mts
// GET /health/details: Terminus's body for staff. The probes (/livez, /readyz) are open
// and say little; this route names what is wrong, so it needs a staff token. Terminus
// throws a 503 HttpException for a failing check, and the global filter would turn that
// into the contract's `INTERNAL`: the route answers its own 503 with Terminus's body.
import { All, Controller, Get, Res, ServiceUnavailableException } from "@nestjs/common";
import { HealthCheck, HealthCheckService } from "@nestjs/terminus";
import type { HealthCheckResult } from "@nestjs/terminus";
import type { Response } from "express";
import { Roles } from "../auth/metadata.mts";
import { MethodNotAllowed } from "../pipeline/method-not-allowed.mts";
import { ReadinessIndicator } from "./readiness.indicator.mts";

@Roles(["staff"])
@Controller("health/details")
export class HealthDetailsController {
  readonly health: HealthCheckService;
  readonly readiness: ReadinessIndicator;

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

  @All()
  other(): never {
    throw new MethodNotAllowed("GET");
  }
}
