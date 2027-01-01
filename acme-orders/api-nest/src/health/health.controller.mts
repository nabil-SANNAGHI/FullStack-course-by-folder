// file: acme-orders/api-nest/src/health/health.controller.mts
// The only route of the Nest app (Chapter 5.4 adds the others): GET /health answers
// the contract's bytes, {"status":"ok"}. A controller class and one @Get() method;
// @Public() opens it to a caller with no token (Section 5.5.4).
import { All, Controller, Get } from "@nestjs/common";
import { Public } from "../auth/metadata.mts";
import { MethodNotAllowed } from "../pipeline/method-not-allowed.mts";

export interface HealthBody {
  readonly status: "ok";
}

@Public()
@Controller("health")
export class HealthController {
  @Get()
  check(): HealthBody {
    return { status: "ok" };
  }

  @All()
  other(): never {
    throw new MethodNotAllowed("GET");
  }
}
