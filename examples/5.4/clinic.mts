// file: examples/5.4/clinic.mts
import "reflect-metadata";
import { Body, Controller, Get, Module, Param, Post, Res, ValidationPipe }
  from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { NestFactory } from "@nestjs/core";
import type { Response } from "express";
import type { AddressInfo } from "node:net";
import * as z from "zod";
import type { ThingDto as TypeOnly } from "./thing-dto.mts";

const newThing = z.object({ ref: z.string().min(1), qty: z.int().min(1) });
const bad = '{"ref":"","qty":0,"name":1}';

@Controller("clinic")
class Clinic {
  // a. a schema and no pipe
  @Post("a") a(@Body({ schema: newThing }) body: unknown): unknown { return body; }
  // b. `:ref` declared before `export`
  @Get(":ref") b(@Param("ref") ref: string): unknown { return { ref }; }
  @Get("export") exported(): unknown { return { export: true }; }
  // c. `@Res()` and no answer
  @Get("c/hang") c(@Res() _res: Response): unknown { return { sent: true }; }
  // d. a DTO class imported as a type
  @Post("d") d(@Body(new ValidationPipe()) body: TypeOnly): unknown { return body; }
  // e. the stored shape goes out
  @Get("e/leak") e(): unknown { return { id: "u1", passwordHash: "x9f-not-real" }; }
}

@Module({ controllers: [Clinic] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const probe = async (label: string, path: string, body?: string): Promise<void> => {
    const init = body === undefined ? {} : { method: "POST", body,
      headers: { "content-type": "application/json" } };
    try {
      const res = await fetch(`http://127.0.0.1:${port}/clinic/${path}`,
        { ...init, signal: AbortSignal.timeout(400) });
      const type = res.headers.get("content-type")?.split(";")[0];
      console.log(`${label} ${res.status} ${type} ${await res.text()}`);
    } catch (error) {
      console.log(`${label} no answer in 400 ms (${(error as Error).name})`);
    }
  };
  await probe("a. bad body      ", "a", bad);
  await probe("b. /export       ", "export");
  await probe("c. /c/hang       ", "c/hang");
  await probe("d. bad body      ", "d", bad);
  await probe("e. /e/leak       ", "e/leak");
  const schemaArgs = Reflect.getMetadata(ROUTE_ARGS_METADATA, Clinic, "a") as
    Record<string, { schema?: unknown; pipes: unknown[] }>;
  for (const [key, arg] of Object.entries(schemaArgs)) {
    console.log(`ROUTE_ARGS_METADATA a ${key}: schema=${arg.schema !== undefined}`
      + ` pipes=${arg.pipes.length}`);
  }
  const types = Reflect.getMetadata("design:paramtypes", Clinic.prototype, "d") as
    { name: string }[];
  console.log("design:paramtypes d:  ", JSON.stringify(types.map((t) => t.name)));
} finally {
  await app.close();
}
