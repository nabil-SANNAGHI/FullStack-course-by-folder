// file: examples/5.4/limit-compare.mts
import { Controller, DefaultValuePipe, Get, Module, ParseIntPipe, Query,
  StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const page = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) });

@Controller("orders")
class Orders {
  @Get("raw") raw(@Query("limit") limit?: string): unknown {
    return { limit: Number(limit) };
  }
  @Get("pipe")
  pipe(@Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number): unknown {
    return { limit };
  }
  @Get("schema")
  schema(@Query({ schema: page, pipes: [StandardSchemaValidationPipe] })
    query: { limit: number }): unknown {
    return { limit: query.limit };
  }
}

@Module({ controllers: [Orders] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const answer = async (route: string, query: string): Promise<string> => {
    const res = await fetch(`http://127.0.0.1:${port}/orders/${route}${query}`);
    const body = await res.json() as { limit?: number };
    return res.status === 200 ? `200:${JSON.stringify(body.limit)}` : `${res.status}`;
  };
  for (const limit of ["", "5", "0", "101", "abc", "007", "1&limit=2"]) {
    const query = limit === "" ? "" : `?limit=${limit}`;
    const label = limit === "" ? "(absent)" : limit;
    console.log(`${label.padEnd(10)} raw ${(await answer("raw", query)).padEnd(8)}`
      + ` pipe ${(await answer("pipe", query)).padEnd(7)}`
      + ` schema ${await answer("schema", query)}`);
  }
} finally {
  await app.close();
}
