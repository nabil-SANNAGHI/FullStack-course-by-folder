// file: examples/5.5/unhandled.mts
import { BadRequestException, Controller, Get, Module } from "@nestjs/common";
import type { LoggerService } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller("t")
class T {
  @Get("bug") bug(): never { throw new Error("secret detail"); }
  @Get("bad") bad(): never { throw new BadRequestException("nope"); }
}
@Module({ controllers: [T] })
class App {}

const logged: string[] = [];
const recorder: LoggerService = {
  log: () => undefined,
  warn: () => undefined,
  error: (message: unknown, ...rest: unknown[]) => void logged.push(
    `${typeof message} ${String(message).split("\n")[0]} | extra: `
    + rest.map((part) => typeof part === "string" ? part : typeof part).join(" / ")),
};

const modes = [["recording logger", recorder], ["logger: false", false]] as const;
for (const [label, logger] of modes) {
  logged.length = 0;
  const app = await NestFactory.create(App, { logger, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    console.log(`== ${label}`);
    for (const path of ["bug", "bad"]) {
      const res = await fetch(`http://127.0.0.1:${port}/t/${path}`,
        { signal: AbortSignal.timeout(2000) });
      console.log(`GET /t/${path}: ${res.status} ${await res.text()}`);
    }
    console.log(`error calls: ${logged.length}`);
    for (const line of logged) console.log(`  ${line}`);
  } finally {
    await app.close();
  }
}
