// file: acme-orders/api-nest/src/pipeline/timeout.interceptor.mts
// Stops waiting after HANDLER_TIMEOUT_MS and answers 503 TIMEOUT (Section 5.5.7). It
// does not stop the handler: the work keeps running and may finish after the answer.
import { Inject, Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { catchError, throwError, timeout, TimeoutError } from "rxjs";
import type { Observable } from "rxjs";
import { TenantSettings } from "../tenant/tenant-settings.mts";
import { HANDLER_TIMEOUT_MS } from "../tokens.mts";

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  readonly ms: number;
  readonly settings: TenantSettings;

  constructor(@Inject(HANDLER_TIMEOUT_MS) ms: number, settings: TenantSettings) {
    this.ms = ms;
    this.settings = settings;
  }

  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // the tenant's own deadline if it has one, else the default
    const ms = this.settings.current().timeoutMs ?? this.ms;
    return next.handle().pipe(
      timeout(ms),
      catchError((error: unknown) => throwError(() => error instanceof TimeoutError
        ? new ServiceUnavailableException({ error: { code: "TIMEOUT" } })
        : error)),
    );
  }
}
