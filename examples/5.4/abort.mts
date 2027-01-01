// file: examples/5.4/abort.mts
import { Controller, Get, Module, StreamableFile } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { once } from "node:events";
import { Readable } from "node:stream";
import type { AddressInfo } from "node:net";

let source: Readable | undefined;

@Controller("x")
class Endless {
  @Get("endless") endless(): StreamableFile {
    source = new Readable({
      read() { setImmediate(() => this.push("line\n".repeat(1000))); },
    });
    return new StreamableFile(source, { type: "application/x-ndjson" });
  }
}

@Module({ controllers: [Endless] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const leave = new AbortController();
  const res = await fetch(`http://127.0.0.1:${port}/x/endless`, { signal: leave.signal });
  await res.body!.getReader().read();
  console.log(`before abort: source.destroyed = ${source?.destroyed}`);
  const closed = once(source!, "close");
  leave.abort();
  await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 3000))]);
  console.log(`after abort: source.destroyed = ${source?.destroyed}`);
} finally {
  await app.close();
}
