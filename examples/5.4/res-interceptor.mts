// file: examples/5.4/res-interceptor.mts
import {
  Controller, Get, HttpCode, Injectable, Module, Res, UseInterceptors,
  type CallHandler, type ExecutionContext, type NestInterceptor,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Response } from "express";
import { map, type Observable } from "rxjs";
import type { AddressInfo } from "node:net";

const log: string[] = [];

@Injectable()
class Wrap implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    log.push("before");
    return next.handle().pipe(map((value) => {
      log.push("after");
      return { wrapped: value };
    }));
  }
}

@Controller("x")
@UseInterceptors(Wrap)
class Routes {
  @Get("plain") plain() { return { a: 1 }; }
  @Get("res") @HttpCode(202) own(@Res() res: Response) { res.json({ own: true }); }
  @Get("pass") @HttpCode(202) pass(@Res({ passthrough: true }) _res: Response) {
    return { a: 1 };
  }
}

@Module({ controllers: [Routes] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["plain", "res", "pass"]) {
    log.length = 0;
    const res = await fetch(`http://127.0.0.1:${port}/x/${path}`);
    const body = await res.text();
    console.log(`${path.padEnd(5)} ${res.status} ${body} log: ${log.join(",")}`);
  }
} finally {
  await app.close();
}
