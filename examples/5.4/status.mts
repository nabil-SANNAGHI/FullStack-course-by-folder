// file: examples/5.4/status.mts
import {
  Controller, Delete, Get, Header, HttpCode, HttpStatus, Module, Patch, Post, Put,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller("t")
class T {
  @Post() create(): unknown { return { made: true }; }
  @Get("list") list(): unknown { return [1, 2]; }
  @Get("text") text(): unknown { return "plain text"; }
  @Get("num") num(): unknown { return 42; }
  @Get("nothing") nothing(): unknown { return undefined; }
  @Get("null") isNull(): unknown { return null; }
  @Get("late") async late(): Promise<unknown> { return Promise.resolve({ late: true }); }
  @Put("p") put(): unknown { return { put: true }; }
  @Patch("p") patch(): unknown { return { patch: true }; }
  @Delete("p") del(): unknown { return { del: true }; }
  @Post("accepted") @HttpCode(HttpStatus.ACCEPTED) accepted(): unknown {
    return { queued: true };
  }
  @Post("empty") @HttpCode(HttpStatus.NO_CONTENT) empty(): unknown { return undefined; }
  @Get("hdr") @Header("Cache-Control", "no-store") hdr(): unknown { return {}; }
}

@Module({ controllers: [T] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const calls: [string, string][] = [
    ["POST", "/t"], ["GET", "/t/list"], ["GET", "/t/text"], ["GET", "/t/num"],
    ["GET", "/t/nothing"], ["GET", "/t/null"], ["GET", "/t/late"], ["PUT", "/t/p"],
    ["PATCH", "/t/p"], ["DELETE", "/t/p"], ["POST", "/t/accepted"],
    ["POST", "/t/empty"], ["GET", "/t/hdr"],
  ];
  for (const [method, path] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      body: method === "GET" || method === "DELETE" ? undefined : "{}",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(2000),
    });
    const type = res.headers.get("content-type") ?? "-";
    const cache = res.headers.get("cache-control");
    const extra = cache === null ? "" : ` cache-control=${cache}`;
    const line = `${method} ${path} -> ${res.status} ${type}${extra} ${await res.text()}`;
    console.log(line.trimEnd());
  }
} finally {
  await app.close();
}
