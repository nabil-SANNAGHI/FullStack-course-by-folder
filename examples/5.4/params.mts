// file: examples/5.4/params.mts
import {
  Body, Controller, Get, Headers, Module, Param, Post, Query, Req,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Request } from "express";
import type { AddressInfo } from "node:net";

@Controller("p")
class P {
  @Get("one/:ref") one(@Param("ref") ref: string): unknown {
    return { ref, type: typeof ref };
  }
  @Get("all/:a/:b") all(@Param() params: unknown): unknown {
    return { params };
  }
  @Get("q") q(@Query() query: unknown): unknown {
    return { query };
  }
  @Get("limit") limit(@Query("limit") limit: number): unknown {
    return { limit, type: typeof limit };
  }
  @Get("h") h(@Headers("x-request-id") id: string): unknown {
    return { id };
  }
  @Post("b") b(@Body() body: unknown): unknown {
    return { body, type: typeof body };
  }
  @Get("r") r(@Req() req: Request): unknown {
    return { method: req.method, url: req.originalUrl };
  }
}

@Module({ controllers: [P] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const json = { "content-type": "application/json" };
  const calls: [string, string, string?, Record<string, string>?][] = [
    ["GET", "/p/one/A%2FB"],
    ["GET", "/p/all/x/y"],
    ["GET", "/p/q?limit=5&cursor=abc"],
    ["GET", "/p/q?limit=1&limit=2"],
    ["GET", "/p/q?a[b]=1"],
    ["GET", "/p/limit?limit=5"],
    ["GET", "/p/limit"],
    ["GET", "/p/h", undefined, { "x-request-id": "r-1" }],
    ["POST", "/p/b", '{"a":1}', json],
    ["POST", "/p/b", "[1]", json],
    ["POST", "/p/b", "", json],
    ["POST", "/p/b", "hello", { "content-type": "text/plain" }],
    ["GET", "/p/r?x=1"],
  ];
  for (const [method, path, body, headers] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      body,
      headers,
      signal: AbortSignal.timeout(2000),
    });
    const sent = body === undefined ? "" : ` ${JSON.stringify(body)}`;
    console.log(`${method} ${path}${sent} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
