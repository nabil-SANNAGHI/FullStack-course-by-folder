// file: acme-orders/api-nest/src/health/health.controller.mts
// The only route of the Nest app (Chapter 5.4 adds the others): GET /health answers
// the contract's bytes, {"status":"ok"}. A controller class and one @Get() method.
import { Controller, Get } from "@nestjs/common";

export interface HealthBody {
  readonly status: "ok";
}

@Controller("health")
export class HealthController {
  @Get()
  check(): HealthBody {
    return { status: "ok" };
  }
}
