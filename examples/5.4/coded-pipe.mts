// file: examples/5.4/coded-pipe.mts
import { BadRequestException, Body, Controller, Get, Module, Post, Query,
  StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const orderBody = z.object({ ref: z.string().min(1, "ref is required") });
const listQuery = z.object({
  limit: z.coerce.number({ error: "limit must be 1 to 100" })
    .int().min(1).max(100),
});

// The factory sees the issues only, so each place gets its own pipe and code.
const coded = (code: string): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
  });

@Controller("orders")
class Orders {
  @Post() create(
    @Body({ schema: orderBody, pipes: [coded("INVALID_ORDER")] }) body: unknown,
  ): unknown {
    return { body };
  }
  @Get() list(
    @Query({ schema: listQuery, pipes: [coded("INVALID_QUERY")] }) query: unknown,
  ): unknown {
    return { query };
  }
}

@Module({ controllers: [Orders] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/orders`;
  const body = await fetch(base, { method: "POST", body: '{"ref":""}',
    headers: { "content-type": "application/json" } });
  console.log("body ", body.status, JSON.stringify(await body.json()));
  const query = await fetch(`${base}?limit=abc`);
  console.log("query", query.status, JSON.stringify(await query.json()));
} finally {
  await app.close();
}
