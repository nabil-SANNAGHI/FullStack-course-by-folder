// file: examples/5.4/streamable.mts
import { Controller, Get, Module, StreamableFile } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Readable } from "node:stream";
import type { AddressInfo } from "node:net";

async function* failingExport(failAfterFirst: boolean): AsyncGenerator<string> {
  if (failAfterFirst) yield '{"ref":"PO-1"}\n';
  throw new Error("disk read failed");
}

@Controller("x")
class Exports {
  @Get("ok") ok(): StreamableFile {
    return new StreamableFile(Readable.from(['{"ref":"PO-1"}\n', '{"ref":"PO-2"}\n']),
      { type: "application/x-ndjson" });
  }
  @Get("file") file(): StreamableFile {
    return new StreamableFile(Buffer.from("hello"),
      { disposition: 'attachment; filename="a.txt"', length: 5 });
  }
  @Get("before") before(): StreamableFile {
    return new StreamableFile(Readable.from(failingExport(false)));
  }
  @Get("after") after(): StreamableFile {
    return new StreamableFile(Readable.from(failingExport(true)),
      { type: "application/x-ndjson" });
  }
}

@Module({ controllers: [Exports] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/x`;
  for (const path of ["ok", "file", "before"]) {
    const res = await fetch(`${base}/${path}`, { signal: AbortSignal.timeout(2000) });
    const h = (name: string): string => res.headers.get(name) ?? "-";
    const head = `${path} -> ${res.status} ${h("content-type")}`;
    console.log(`${head} | ${h("content-disposition")} | len ${h("content-length")}`
      + ` | ${JSON.stringify(await res.text())}`);
  }
  const res = await fetch(`${base}/after`, { signal: AbortSignal.timeout(2000) });
  const reader = res.body!.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  console.log(`after -> ${res.status} first chunk ${JSON.stringify(first)}`);
  try {
    while (!(await reader.read()).done) { /* drain */ }
    console.log("after -> body ended cleanly");
  } catch (error) {
    console.log(`after -> body failed: ${(error as Error).name}`);
  }
  const again = await fetch(`${base}/ok`, { signal: AbortSignal.timeout(2000) });
  console.log(`next request -> ${again.status}`);
} finally {
  await app.close();
}
