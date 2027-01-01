// file: examples/5.4/paths.mts
import { Controller, Get, Module, Param } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller("f")
class Files {
  @Get("splat/*splat")
  splat(@Param("splat") parts: string[]): { splat: string[] } {
    return { splat: parts };
  }
  @Get("opt{/:id}") opt(@Param("id") id?: string): { id: string | null } {
    return { id: id ?? null };
  }
}

@Module({ controllers: [Files] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  for (const path of ["/f/splat/a/b", "/f/opt/7", "/f/opt"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      signal: AbortSignal.timeout(2000),
    });
    console.log(`GET ${path} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
