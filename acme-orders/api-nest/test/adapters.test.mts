// file: acme-orders/api-nest/test/adapters.test.mts
// One module on the Express adapter and on the Fastify adapter (Section 5.10.5): the
// filter of Section 5.5.9 is written for Express and fails on Fastify, a filter that asks
// HttpAdapterHost to reply works on both, and the load script of Section 4.9.12 reports
// the same shape from both. Shape only: a comparison of two timings is not a test.
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Catch, Controller, Get, HttpException, Module } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter, INestApplication } from "@nestjs/common";
import { APP_FILTER, HttpAdapterHost, NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import { loadRun } from "../../server/bin/load.mts";

const limit = { timeout: 30_000 };
const body = { error: { code: "FORM" } };

// The Express form, as AppExceptionFilter writes it: Express's response methods.
@Catch(HttpException)
class ExpressForm implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<{
      status(code: number): { json(value: unknown): void };
    }>();
    res.status(exception.getStatus()).json(body);
  }
}

// The neutral form: the adapter writes the response, so the filter never knows which.
@Catch(HttpException)
class Neutral implements ExceptionFilter {
  readonly host: HttpAdapterHost;
  constructor(host: HttpAdapterHost) {
    this.host = host;
  }
  catch(exception: HttpException, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse();
    this.host.httpAdapter.reply(res, body, exception.getStatus());
  }
}

@Controller()
class Routes {
  static served = 0; // the calls `items` has answered, in this process
  @Get("items") items(): { ok: true } { Routes.served++; return { ok: true }; }
  @Get("teapot") teapot(): never { throw new HttpException("short", 418); }
}

function moduleWith(neutral: boolean) {
  @Module({
    controllers: [Routes],
    providers: [{
      provide: APP_FILTER,
      inject: [HttpAdapterHost],
      useFactory: (host: HttpAdapterHost) =>
        neutral ? new Neutral(host) : new ExpressForm(),
    }],
  })
  class Adapted {}
  return Adapted;
}

type Adapter = "express" | "fastify";

async function start(adapter: Adapter, neutral: boolean, t: TestContext) {
  const options = { logger: false, abortOnError: false } as const;
  const app: INestApplication = await NestFactory.create(
    moduleWith(neutral),
    adapter === "express" ? new ExpressAdapter() : new FastifyAdapter(),
    options,
  );
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const port = (app.getHttpServer().address() as AddressInfo).port;
  return `http://127.0.0.1:${port}`;
}

test("the neutral filter answers alike on both adapters", limit, async (t) => {
  for (const adapter of ["express", "fastify"] as const) {
    const res = await fetch(`${await start(adapter, true, t)}/teapot`);
    assert.equal(res.status, 418, adapter);
    assert.deepEqual(await res.json(), body, adapter);
  }
});

test("the Express-form filter works on Express, fails on Fastify", limit, async (t) => {
  const express = await start("express", false, t);
  const fastify = await start("fastify", false, t);
  assert.equal((await fetch(`${express}/teapot`)).status, 418);
  const broken = await fetch(`${fastify}/teapot`);
  assert.equal(broken.status, 500);
  assert.deepEqual(await broken.json(),
    { statusCode: 500, message: "Internal server error" });
});

test("the load script counts the answers that are not 2xx, on both adapters", limit,
  async (t) => {
    for (const adapter of ["express", "fastify"] as const) {
      const url = `${await start(adapter, true, t)}/teapot`;
      const report = await loadRun(url, { requests: 12, concurrency: 3 });
      assert.equal(report.failed, 12, adapter);
    }
  });

test("the load script reports the same shape from both adapters", limit, async (t) => {
  for (const adapter of ["express", "fastify"] as const) {
    const url = `${await start(adapter, true, t)}/items`;
    const before = Routes.served;
    const report = await loadRun(url, { requests: 40, concurrency: 4 });
    assert.equal(Routes.served - before, 40, adapter);
    assert.equal(report.requests, 40, adapter);
    assert.equal(report.failed, 0, adapter);
    assert.ok(report.throughput > 0, adapter);
    assert.ok(report.p50 <= report.p95 && report.p95 <= report.p99, adapter);
  }
});
