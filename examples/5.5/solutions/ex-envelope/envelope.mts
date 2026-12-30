// file: examples/5.5/solutions/ex-envelope/envelope.mts
// Solution of examples/5.5/exercises/ex-envelope/envelope.mts.
import { Controller, Get, Injectable, UseInterceptors } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { map, of } from "rxjs";
import type { Observable } from "rxjs";

// Envelope wraps what the handler returns: [1] becomes { data: [1] }.
@Injectable()
export class Envelope implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((data) => ({ data })));
  }
}

// Stale answers { stale: true } at once, without calling the handler, when the
//    request has the header `x-cache-only: 1`. Otherwise it lets the request through.
@Injectable()
export class Stale implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();
    return request.headers["x-cache-only"] === "1" ? of({ stale: true }) : next.handle();
  }
}

export const handled = { calls: 0 };

// Given: Stale is outermost, so a stale answer is not wrapped.
@UseInterceptors(Stale, Envelope)
@Controller("items")
export class Items {
  @Get() list(): unknown {
    handled.calls += 1;
    return [{ id: "I-1" }];
  }
}
