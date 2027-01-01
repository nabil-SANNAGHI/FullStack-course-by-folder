// file: examples/5.4/schema-pipe.mts
import { Body, Controller, Get, Module, Post, Query,
  StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const newThing = z.object({
  ref: z.string().min(1, "required"),
  qty: z.int().min(1, "must be 1 or more"),
});
const page = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) });
type NewThing = z.output<typeof newThing>;
const pipes = [StandardSchemaValidationPipe];
const rawPipe = new StandardSchemaValidationPipe({ transform: false });

@Controller("things")
class Things {
  // A schema and no pipe: nothing runs it.
  @Post("open") open(@Body({ schema: newThing }) body: unknown): unknown {
    return { body };
  }
  @Post() create(@Body({ schema: newThing, pipes }) body: NewThing): unknown {
    return { body };
  }
  @Post("raw")
  raw(@Body({ schema: newThing, pipes: [rawPipe] }) body: unknown): unknown {
    return { body };
  }
  @Get() list(@Query({ schema: page, pipes }) q: { limit: number }): unknown {
    return { limit: q.limit, type: typeof q.limit };
  }
}

@Module({ controllers: [Things] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/things`;
  const post = async (label: string, path: string, body: string): Promise<void> => {
    const res = await fetch(`${base}${path}`, { method: "POST", body,
      headers: { "content-type": "application/json" } });
    const json = await res.json() as { message?: string[] };
    console.log(`${label} -> ${res.status} ${JSON.stringify(json.message ?? json)}`);
  };
  const get = async (label: string, query: string): Promise<void> => {
    const res = await fetch(`${base}${query}`);
    const json = await res.json() as { message?: string[] };
    console.log(`${label} -> ${res.status} ${JSON.stringify(json.message ?? json)}`);
  };
  const bad = '{"ref":"","qty":0}';
  const extra = '{"ref":"PO-1","qty":2,"extra":"x"}';
  await post("no pipe, bad body ", "/open", bad);
  await post("pipe, bad body    ", "", bad);
  await post("pipe, extra key   ", "", extra);
  await post("transform: false  ", "/raw", extra);
  await get("query limit=5     ", "?limit=5");
  await get("query no limit    ", "");
  await get("query limit=abc   ", "?limit=abc");
} finally {
  await app.close();
}
