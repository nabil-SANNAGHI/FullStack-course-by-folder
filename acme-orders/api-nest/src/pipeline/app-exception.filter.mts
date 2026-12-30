// file: acme-orders/api-nest/src/pipeline/app-exception.filter.mts
// The one place a Nest request is answered after a failure (Section 5.5.9): it calls
// the Part 04 handleError unchanged, so the mapping, the log rows and the JSON equal
// the Express error layer's. It writes on the raw response, which is Express's; the
// HttpAdapterHost form that Fastify needs is Chapter 5.10's.
import { Catch, Inject, Injectable } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";
import { handleError } from "../../../server/src/http/error-handler.mts";
import type { Logger } from "../../../server/src/log/logger.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { LOGGER } from "../tokens.mts";
import { toKnownNestError } from "./known-error.mts";
import { MethodNotAllowed } from "./method-not-allowed.mts";

@Catch()
@Injectable()
export class AppExceptionFilter implements ExceptionFilter {
  readonly logger: Logger;
  readonly tenant: TenantContext;

  constructor(@Inject(LOGGER) logger: Logger, tenant: TenantContext) {
    this.logger = logger;
    this.tenant = tenant;
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof MethodNotAllowed) response.set("allow", exception.allow);
    const tenantId = this.tenant.peek() ?? "unresolved";
    handleError(response, toKnownNestError(exception), this.logger.child({ tenantId }));
  }
}
