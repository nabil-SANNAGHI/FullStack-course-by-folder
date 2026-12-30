// file: examples/5.4/quiz/quiz.mts
// The 5.4.15 quiz: one program, one line of output for each of the nine items.
// Usage (repository root): node scripts/run-nest-example.mjs examples/5.4/quiz/quiz.mts
import "reflect-metadata";
import {
  Body, ClassSerializerInterceptor, Controller, Get, Module, Param, ParseIntPipe, Post,
  Query, UseInterceptors, ValidationPipe,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Exclude } from "class-transformer";
import { IsString } from "class-validator";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const schema = z.object({ ref: z.string() });
class Row {
  id = "u1";
  @Exclude() passwordHash = "s3";
}
class Thing {
  @IsString() ref!: string;
}

@Controller("q")
class Quiz {
  @Post("bare") bare(): string { return "ok"; } // 1
  @Get("number") number(): number { return 42; } // 2
  @Get("limit") limit(@Query("limit") limit: number): string { // 4
    return typeof limit;
  }
  @Post("open") open(@Body({ schema }) body: unknown): unknown { return body; } // 5
  @Get("int/:n") int(@Param("n", ParseIntPipe) n: number): number { return n; } // 6
  @Get("page") // 7
  page(@Query("limit", ParseIntPipe) limit: number): string { return `limit ${limit}`; }
  @Post("keep") // 8
  keep(@Body(new ValidationPipe({ transform: false })) body: Thing): string {
    return Object.keys(body).join(",");
  }
  @Get("plain") @UseInterceptors(ClassSerializerInterceptor) // 9
  plain(): Row {
    return { ...new Row() }; // a plain copy: the class is gone, so is its metadata
  }
}

@Controller("x")
class Swapped {
  @Get(":ref") one(@Param("ref") ref: string): string { return `one ${ref}`; } // 3
  @Get("export") all(): string { return "export"; } // 3
}

@Module({ controllers: [Quiz, Swapped] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const call = (path: string, init?: RequestInit): Promise<Response> =>
    fetch(`http://127.0.0.1:${port}/q/${path}`, {
      ...init, signal: AbortSignal.timeout(2000) });
  const json = { "content-type": "application/json" };
  const post = (path: string, body: string): Promise<Response> =>
    call(path, { method: "POST", body, headers: json });
  const one = async (n: number, res: Response, text = false): Promise<void> => {
    console.log(n, text ? await res.text() : res.status);
  };
  await one(1, await post("bare", "{}"));
  console.log(2, (await call("number")).headers.get("content-type"));
  await one(3, await call("../x/export"), true);
  await one(4, await call("limit?limit=5"), true);
  await one(5, await post("open", '{"ref":1}'));
  await one(6, await call("int/007"), true);
  await one(7, await call("page?limit=101"), true);
  await one(8, await post("keep", '{"ref":"a","extra":1}'), true);
  await one(9, await call("plain"), true);
} finally {
  await app.close();
}
