// file: examples/5.5/exercises/ex-envelope/envelope.mts
// Exercise: two interceptors, one that wraps and one that short-circuits (Section 5.5.7).
import { Controller, Get, Injectable, UseInterceptors } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import type { Observable } from "rxjs";

// 1. Envelope wraps what the handler returns: [1] becomes { data: [1] }.
@Injectable()
export class Envelope implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    void context;
    return next.handle();
  }
}

// 2. Stale answers { stale: true } at once, without calling the handler, when the
//    request has the header `x-cache-only: 1`. Otherwise it lets the request through.
@Injectable()
export class Stale implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    void context;
    return next.handle();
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
