// file: examples/5.5/route-options.mts
// Two Nest 12.8.0 application options against the route order of Section 5.4.2:
// routeResolutionStrategy and routeConflictPolicy (found in the typings, both off by
// default).
import { Controller, Get, Module } from "@nestjs/common";
import type { NestApplicationOptions } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";

@Controller("t")
class Swapped {
  @Get(":ref") one(): string { return "ref"; }
  @Get("export") all(): string { return "export"; }
}

@Module({ controllers: [Swapped] })
class AppModule {}

const variants: [string, NestApplicationOptions][] = [
  ["default", {}],
  ["routeResolutionStrategy: specificity", { routeResolutionStrategy: "specificity" }],
  ["routeConflictPolicy: shadow error", { routeConflictPolicy: { shadow: "error" } }],
];
for (const [label, options] of variants) {
  try {
    const app = await NestFactory.create(AppModule, {
      logger: false, abortOnError: false, ...options,
    });
    try {
      await app.listen(0, "127.0.0.1");
      const { port } = app.getHttpServer().address() as AddressInfo;
      const res = await fetch(`http://127.0.0.1:${port}/t/export`, {
        signal: AbortSignal.timeout(2000),
      });
      console.log(`${label}: GET /t/export -> ${res.status} ${await res.text()}`);
    } finally {
      await app.close();
    }
  } catch (error) {
    console.log(`${label}: boot failed: ${(error as Error).message.split("\n")[0]}`);
  }
}
