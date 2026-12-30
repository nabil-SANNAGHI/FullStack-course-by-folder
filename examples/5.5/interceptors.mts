// file: examples/5.5/interceptors.mts
import {
  BadRequestException, Controller, Get, Injectable, Module, ParseIntPipe, Query, Res,
  ServiceUnavailableException, UseInterceptors,
} from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Response } from "express";
import type { AddressInfo } from "node:net";
import {
  catchError, map, of, retry, tap, throwError, timeout, TimeoutError,
} from "rxjs";
import type { Observable } from "rxjs";
import { flush, trace } from "./record.mts";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const state = { handlerRuns: 0, finishedLate: false };

@Injectable()
class Logging implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const name = `${context.getClass().name}.${context.getHandler().name}`;
    const started = Date.now();
    trace(`before ${name}`);
    return next.handle().pipe(tap(() =>
      trace(`after ${name}, timed ${Date.now() - started >= 0}`)));
  }
}
@Injectable()
class Envelope implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((value) => {
      trace(`map got ${JSON.stringify(value)}`);
      return { data: value };
    }));
  }
}
@Injectable()
class Deadline implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(timeout(50), catchError((error: unknown) =>
      throwError(() => error instanceof TimeoutError
        ? new ServiceUnavailableException({ error: { code: "TIMEOUT" } }) : error)));
  }
}
@Injectable()
class Again implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(retry(2));
  }
}
@Injectable()
class Seen implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(tap({
      error: (error: unknown) => trace(`error path saw ${(error as Error).name}`),
    }));
  }
}
@Injectable()
class Stale implements NestInterceptor {
  intercept(_context: ExecutionContext, _next: CallHandler): Observable<unknown> {
    return of({ total: 0, stale: true }); // never calls next.handle()
  }
}

const intPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException("n"),
});

@Controller("orders")
class Orders {
  @Get("list") @UseInterceptors(Logging, Envelope) list() { return { total: 3 }; }
  @Get("slow") @UseInterceptors(Deadline) async slow(): Promise<string> {
    await sleep(150);
    state.finishedLate = true;
    return "stored";
  }
  @Get("flaky") @UseInterceptors(Again) flaky(): string {
    state.handlerRuns += 1;
    if (state.handlerRuns < 3) throw new Error("not yet");
    return `ok after ${state.handlerRuns} calls`;
  }
  @Get("total") @UseInterceptors(Stale) total() {
    state.handlerRuns = 99;
    return { total: 3 };
  }
  @Get("res") @UseInterceptors(Envelope) own(@Res() res: Response): void {
    res.json({ own: true });
  }
  @Get("pass") @UseInterceptors(Envelope)
  pass(@Res({ passthrough: true }) _res: Response) {
    return { own: false };
  }
  @Get("page") @UseInterceptors(Seen)
  page(@Query("n", intPipe) n: number): number { return n; }
}
@Module({ controllers: [Orders] })
class App {}

const app = await NestFactory.create(App, { logger: false, abortOnError: false });
await app.listen(0, "127.0.0.1");
const { port } = app.getHttpServer().address() as AddressInfo;
try {
  for (const path of ["list", "slow", "flaky", "total", "res", "pass", "page?n=x"]) {
    if (path === "total") state.handlerRuns = 0;
    const res = await fetch(`http://127.0.0.1:${port}/orders/${path}`,
      { signal: AbortSignal.timeout(2000) });
    console.log(`GET /orders/${path} -> ${res.status} ${await res.text()}`);
    if (["list", "res", "pass", "page?n=x"].includes(path)) flush("  recorded:");
    if (path === "slow") {
      await sleep(200);
      console.log(`  handler finished after the answer: ${state.finishedLate}`);
    }
    if (path === "flaky") console.log(`  handler calls: ${state.handlerRuns}`);
    if (path === "total") console.log(`  handler ran: ${state.handlerRuns === 99}`);
  }
} finally {
  await app.close();
}
