// file: examples/5.4/routes.mts
import { Controller, Get, Module, Param, Post } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller("swapped")
class Swapped {
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
}

@Controller("fixed")
class Fixed {
  @Get("export") all(): { export: boolean } {
    return { export: true };
  }
  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {
    return { ref };
  }
  @Post() create(): { made: boolean } {
    return { made: true };
  }
}

@Module({ controllers: [Swapped, Fixed] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const calls = [
    ["GET", "/swapped/export"],
    ["GET", "/fixed/export"],
    ["GET", "/fixed/A-1"],
    ["POST", "/fixed"],
    ["DELETE", "/fixed/A-1"],
  ] as const;
  for (const [method, path] of calls) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      signal: AbortSignal.timeout(2000),
    });
    const text = await res.text();
    const shown = res.ok ? text : (JSON.parse(text) as { message: string }).message;
    console.log(`${method} ${path} -> ${res.status} ${shown}`);
  }
} finally {
  await app.close();
}
