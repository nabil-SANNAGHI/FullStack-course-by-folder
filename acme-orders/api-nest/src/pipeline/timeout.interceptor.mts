// file: acme-orders/api-nest/src/pipeline/timeout.interceptor.mts
// Stops waiting after HANDLER_TIMEOUT_MS and answers 503 TIMEOUT (Section 5.5.7). It
// does not stop the handler: the work keeps running and may finish after the answer.
import { Inject, Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { catchError, throwError, timeout, TimeoutError } from "rxjs";
import type { Observable } from "rxjs";
import { HANDLER_TIMEOUT_MS } from "../tokens.mts";

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  readonly ms: number;

  constructor(@Inject(HANDLER_TIMEOUT_MS) ms: number) {
    this.ms = ms;
  }

  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(this.ms),
      catchError((error: unknown) => throwError(() => error instanceof TimeoutError
        ? new ServiceUnavailableException({ error: { code: "TIMEOUT" } })
        : error)),
    );
  }
}
