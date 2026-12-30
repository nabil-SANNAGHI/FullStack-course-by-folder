// file: examples/5.5/adapter.mts
import {
  BadRequestException, Catch, Controller, Get, Inject, Module,
} from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter, Type } from "@nestjs/common";
import {
  APP_FILTER, BaseExceptionFilter, HttpAdapterHost, NestFactory,
} from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Catch()
class Neutral implements ExceptionFilter {
  readonly #adapter: HttpAdapterHost;
  constructor(@Inject(HttpAdapterHost) adapter: HttpAdapterHost) {
    this.#adapter = adapter;
  }
  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.#adapter;
    const http = host.switchToHttp();
    httpAdapter.setHeader(http.getResponse(), "x-seen-by", "adapter");
    httpAdapter.reply(http.getResponse(), {
      url: httpAdapter.getRequestUrl(http.getRequest()),
      isError: exception instanceof Error,
    }, 418);
  }
}

@Catch()
class Delegating extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    console.log(`  delegating filter saw: ${(exception as Error).message}`);
    super.catch(exception, host);
  }
}

@Controller("z")
class Z {
  @Get("plain") plain(): never { throw new Error("secret detail"); }
  @Get("http") http(): never { throw new BadRequestException("bad"); }
}

async function run(label: string, filter: Type<ExceptionFilter>): Promise<void> {
  @Module({ controllers: [Z], providers: [{ provide: APP_FILTER, useClass: filter }] })
  class App {}
  const app = await NestFactory.create(App, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    for (const path of ["plain", "http"]) {
      const res = await fetch(`http://127.0.0.1:${port}/z/${path}`,
        { signal: AbortSignal.timeout(2000) });
      const seen = res.headers.get("x-seen-by");
      const body = await res.text();
      console.log(`${label}, ${path}: ${res.status} x-seen-by=${seen} ${body}`);
    }
  } finally {
    await app.close();
  }
}

await run("adapter", Neutral);
await run("base", Delegating);
