// file: examples/5.5/pipes.mts
import {
  BadRequestException, Body, Controller, createParamDecorator, Get, Headers, Module,
  Param, Post, Query, Req, StandardSchemaValidationPipe, UsePipes,
} from "@nestjs/common";
import type { ArgumentMetadata, ExecutionContext, PipeTransform } from "@nestjs/common";
import { APP_PIPE, NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import * as z from "zod";

const seen: string[] = [];
class Spy implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    seen.push(`${metadata.type}${metadata.data === undefined ? "" : `(${metadata.data})`}`
      + ` keys=${Object.keys(metadata).join(",")}`);
    return value;
  }
}
const Verb = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<{ method: string }>().method);

// One pipe, one code per input type; a custom value passes through untouched.
const coded = (code: string): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
  });
class ContractPipe implements PipeTransform {
  readonly #by = {
    body: coded("INVALID_ORDER"),
    query: coded("INVALID_QUERY"),
    param: coded("INVALID_PARAM"),
  };
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === "custom" || metadata.schema === undefined) return value;
    return this.#by[metadata.type].transform(value, metadata);
  }
}
class Vanish implements PipeTransform {
  transform(): unknown { return undefined; }
}

const orderBody = z.object({ ref: z.string().min(1, "ref is required") });
const page = z.object({
  limit: z.coerce.number({ error: "limit is 1 or more" }).int().min(1),
});
const id = z.string().regex(/^o-\d+$/, "id looks like o-1");

@UsePipes(new Spy())
@Controller("spy")
class SpyController {
  @Post(":id")
  all(@Body() body: unknown, @Query("q") q: string, @Param("id") id: string,
    @Headers("x-h") h: string, @Req() req: unknown, @Verb() verb: string): string {
    void [body, q, id, h, req, verb];
    return "ok";
  }
}
class Fail implements PipeTransform {
  transform(value: unknown): unknown {
    if (value === "plain") throw new Error("plain error in a pipe");
    if (value === "http") throw new BadRequestException("bad v");
    return value;
  }
}
@Controller("boom")
class Boom {
  @Get() boom(@Query("v", new Fail()) v: string): string { return v; }
  @Get("gone") gone(@Query("v", new Vanish()) v: string | undefined): string {
    return `handler got ${String(v)}`;
  }
}
@Controller("orders")
class Orders {
  @Post() create(
    @Body({ schema: orderBody }) body: unknown,
    @Verb() verb: string,
  ): unknown {
    return { body, verb };
  }
  @Get() list(@Query({ schema: page }) query: unknown): unknown {
    return { query };
  }
  @Get(":id") one(@Param("id", { schema: id }) value: string): string {
    return value;
  }
}
@Module({
  controllers: [SpyController, Boom, Orders],
  providers: [{ provide: APP_PIPE, useClass: ContractPipe }],
})
class App {}

const app = await NestFactory.create(App, { logger: false, abortOnError: false });
await app.listen(0, "127.0.0.1");
const { port } = app.getHttpServer().address() as AddressInfo;
const call = async (method: string, path: string, body?: string, headers = {}) => {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    body,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers },
    signal: AbortSignal.timeout(2000),
  });
  console.log(`${method} ${path} -> ${res.status}`);
  console.log(`  ${await res.text()}`);
};
try {
  await call("POST", "/spy/o-1?q=1", "{}", { "x-h": "v" });
  console.log(`  ${seen.length} of 6 parameters piped:`);
  for (const line of seen) console.log(`  ${line}`);
  for (const v of ["plain", "http", "fine", ""]) {
    await call("GET", v === "" ? "/boom/gone?v=1" : `/boom?v=${v}`);
  }
  await call("POST", "/orders", '{"ref":"A","extra":1}');
  await call("POST", "/orders", '{"ref":""}');
  await call("GET", "/orders?limit=abc");
  await call("GET", "/orders/o-7");
  await call("GET", "/orders/x");
} finally {
  await app.close();
}
