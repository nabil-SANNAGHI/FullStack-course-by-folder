// file: acme-orders/api-nest/src/pipeline/logging.interceptor.mts
// One `handled` row per request that reached a handler and returned (Section 5.5.7):
// the handler's name and the milliseconds it took, as fields. A refusal by the guard
// or a thrown error never reaches `tap`; the filter logs those.
import { Inject, Injectable } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { tap } from "rxjs";
import type { Observable } from "rxjs";
import type { Logger } from "../../../server/src/log/logger.mts";
import { LOGGER } from "../tokens.mts";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  readonly logger: Logger;

  constructor(@Inject(LOGGER) logger: Logger) {
    this.logger = logger;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = performance.now();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    return next.handle().pipe(tap(() => {
      const ms = Math.round(performance.now() - started);
      this.logger.info("handled", { handler, ms });
    }));
  }
}
