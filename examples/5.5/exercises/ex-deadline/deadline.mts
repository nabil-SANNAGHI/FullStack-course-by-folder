// file: examples/5.5/exercises/ex-deadline/deadline.mts
// Exercise: a deadline that answers 503 and does not stop the handler (Section 5.5.7).
import {
  Controller, Get, Injectable, NotFoundException, UseInterceptors,
} from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import type { Observable } from "rxjs";
import { setTimeout as sleep } from "node:timers/promises";

// 1. Deadline gives the handler 30 ms. Past that the request answers 503 with
//    { error: { code: "TIMEOUT" } }. Any other error passes through unchanged.
@Injectable()
export class Deadline implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    void context;
    return next.handle();
  }
}

// Given: a handler that needs 150 ms and counts when it starts and when it ends. The
// check answers: has it finished when the 503 arrives, and 250 ms later?
export const work = { started: 0, finished: 0 };

@UseInterceptors(Deadline)
@Controller("slow")
export class Slow {
  @Get() async run(): Promise<unknown> {
    work.started += 1;
    await sleep(150);
    work.finished += 1;
    return { done: true };
  }
  @Get("medium") async medium(): Promise<unknown> {
    await sleep(60);
    return { done: true };
  }
  @Get("fast") fast(): unknown {
    return { done: true };
  }
  @Get("gone") gone(): unknown {
    throw new NotFoundException();
  }
}
