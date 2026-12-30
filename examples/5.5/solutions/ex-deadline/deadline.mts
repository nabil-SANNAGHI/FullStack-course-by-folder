// file: examples/5.5/solutions/ex-deadline/deadline.mts
// Solution of examples/5.5/exercises/ex-deadline/deadline.mts.
import {
  Controller, Get, Injectable, NotFoundException, ServiceUnavailableException,
  UseInterceptors,
} from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { catchError, throwError, timeout, TimeoutError } from "rxjs";
import type { Observable } from "rxjs";
import { setTimeout as sleep } from "node:timers/promises";

@Injectable()
export class Deadline implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(30),
      catchError((error: unknown) => throwError(() => error instanceof TimeoutError
        ? new ServiceUnavailableException({ error: { code: "TIMEOUT" } })
        : error)),
    );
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
