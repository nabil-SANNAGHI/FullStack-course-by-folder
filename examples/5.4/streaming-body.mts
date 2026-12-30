// file: examples/5.4/streaming-body.mts
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Readable } from "node:stream";
import type { AddressInfo } from "node:net";

@Controller("g")
class Bodies {
  @Get("objects") async *objects(): AsyncGenerator<{ n: number }> {
    yield { n: 1 };
    yield { n: 2 };
  }
  @Get("strings") async *strings(): AsyncGenerator<string> {
    yield "a\n";
    yield "b\n";
  }
  @Get("bare") bare(): Readable { return Readable.from(["x\n", "y\n"]); }
}

@Module({ controllers: [Bodies] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["objects", "strings", "bare"]) {
    const res = await fetch(`http://127.0.0.1:${port}/g/${path}`,
      { signal: AbortSignal.timeout(2000) });
    console.log(`${path} -> ${res.status} ${res.headers.get("content-type")}`
      + ` ${JSON.stringify(await res.text())}`);
  }
} finally {
  await app.close();
}
