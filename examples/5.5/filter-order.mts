// file: examples/5.5/filter-order.mts
import {
  BadRequestException, Catch, Controller, Get, HttpException, Module, NotFoundException,
  UseFilters,
} from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter, Type } from "@nestjs/common";
import { APP_FILTER, NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import type { Response } from "express";
import type { AddressInfo } from "node:net";

const answer = (self: object, host: ArgumentsHost): void =>
  void host.switchToHttp().getResponse<Response>().json({ by: self.constructor.name });

@Catch() class All implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void { answer(this, host); }
}
@Catch() class GlobalAll implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void { answer(this, host); }
}
@Catch(HttpException) class AnyHttp implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void { answer(this, host); }
}
@Catch(NotFoundException) class Missing implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void { answer(this, host); }
}

@Controller("x")
class X {
  @Get("http") http(): never { throw new BadRequestException(); }
  @Get("plain") plain(): never { throw new Error("a bug"); }
  @UseFilters(Missing) @Get("missing") missing(): never { throw new NotFoundException(); }
  @UseFilters(Missing) @Get("bad") bad(): never { throw new BadRequestException(); }
}

async function run(label: string, providers: Type<unknown>[], global: ExceptionFilter[],
  paths: string[]): Promise<void> {
  @Module({
    controllers: [X],
    providers: providers.map((useClass) => ({ provide: APP_FILTER, useClass })),
  })
  class App {}
  const app: INestApplication = await NestFactory.create(App,
    { logger: false, abortOnError: false });
  app.useGlobalFilters(...global);
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    for (const path of paths) {
      const res = await fetch(`http://127.0.0.1:${port}/x/${path}`,
        { signal: AbortSignal.timeout(2000) });
      console.log(`${label}, ${path}: ${await res.text()}`);
    }
  } finally {
    await app.close();
  }
}

const both = ["http", "plain"];
await run("useGlobalFilters(All, AnyHttp)", [], [new All(), new AnyHttp()], both);
await run("useGlobalFilters(AnyHttp, All)", [], [new AnyHttp(), new All()], both);
await run("APP_FILTER All, AnyHttp", [All, AnyHttp], [], ["http"]);
await run("APP_FILTER AnyHttp, All", [AnyHttp, All], [], ["http"]);
const one = ["plain"];
await run("APP_FILTER All, useGlobalFilters(GlobalAll)", [All], [new GlobalAll()], one);
await run("method Missing + global All", [], [new All()], ["missing", "bad"]);
