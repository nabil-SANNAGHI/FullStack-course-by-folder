// file: examples/5.10/adapters.mts
// The same routes on the Express adapter and on the Fastify adapter (Section 5.10.5),
// each with the Express-form filter and the neutral one. Port 0, never printed.
import "reflect-metadata";
import { Catch, Controller, Get, HttpException, Inject, Module } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter, INestApplication } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import { APP_FILTER, HttpAdapterHost, NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import type { AddressInfo } from "node:net";
import { ExpressForm, Neutral } from "./adapter-filters-cut.mts";

@Controller()
class Routes {
  @Get("ping") ping(): { ok: true } { return { ok: true }; }
  @Get("teapot") teapot(): never { throw new HttpException("short", 418); }
  @Get("shape") shape(): never { throw new HttpException("look", 400); }
}

@Catch(HttpException)
class Shape implements ExceptionFilter { // reports which methods the response has
  readonly #adapter: HttpAdapterHost;
  constructor(@Inject(HttpAdapterHost) adapter: HttpAdapterHost) {
    this.#adapter = adapter;
  }
  catch(_exception: HttpException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Record<string, unknown>>();
    const names = ["status", "json", "set", "code", "send"];
    const has = names.map((n) => `${n}:${typeof response[n] === "function"}`);
    this.#adapter.httpAdapter.reply(response, { has: has.join(" ") }, 200);
  }
}

async function start(adapter: string, filter: Type<ExceptionFilter>) {
  @Module({
    controllers: [Routes],
    providers: [{ provide: APP_FILTER, useClass: filter }],
  })
  class App {}
  const app: INestApplication = adapter === "express"
    ? await NestFactory.create(App, new ExpressAdapter(), { logger: false })
    : await NestFactory.create(App, new FastifyAdapter(), { logger: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, base: `http://127.0.0.1:${port}` };
}

async function get(base: string, path: string): Promise<string> {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
  const text = await res.text();
  const sent = ["x-powered-by", "x-by"].flatMap((n) => {
    const value = res.headers.get(n);
    return value === null ? [] : [`${n}: ${value}`];
  });
  const tail = sent.length > 0 ? ` [${sent.join("; ")}]` : "";
  return `${res.status} ${text}${tail}`;
}

const neutral: Record<string, string> = {};
for (const adapter of ["express", "fastify"]) {
  const filters = [["express-form", ExpressForm], ["neutral", Neutral]] as const;
  for (const [label, filter] of filters) {
    const { app, base } = await start(adapter, filter);
    try {
      console.log(`${adapter} + ${label}`);
      for (const path of ["/ping", "/teapot", "/nope"]) {
        const line = await get(base, path);
        console.log(`  GET ${path}: ${line}`);
        if (label === "neutral") neutral[adapter + path] = line.replace(/ \[.*$/, "");
      }
    } finally {
      await app.close();
    }
  }
  const { app, base } = await start(adapter, Shape);
  try {
    console.log(`${adapter} response has: ${(await get(base, "/shape")).split(" [")[0]}`);
  } finally {
    await app.close();
  }
}
const paths = ["/ping", "/teapot", "/nope"];
const same = paths.map((p) => neutral[`express${p}`] === neutral[`fastify${p}`]);
console.log(`neutral filter, same status and body on both: ${same.join(" ")}`);
