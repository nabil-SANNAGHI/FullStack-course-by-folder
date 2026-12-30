// file: examples/5.4/express-settings.mts
// Where the Express settings must be set (Section 5.4.12). One route, `GET /echo`, in two
// apps: one sets the settings on the Express instance after `create` (through
// `getHttpAdapter().getInstance()`), the other on an `express()` that it hands to
// `ExpressAdapter`. Each prints the status of three paths and the `x-powered-by` header.
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import express from "express";
import type { Express } from "express";
import type { AddressInfo } from "node:net";

@Controller("echo")
class Echo {
  @Get()
  echo(): { ok: true } {
    return { ok: true };
  }
}

@Module({ controllers: [Echo] })
class AppModule {}

function settle(instance: Express): void {
  instance.disable("x-powered-by");
  instance.enable("case sensitive routing");
  instance.enable("strict routing");
}

const options = { logger: false, abortOnError: false } as const;
const handed = express();
settle(handed);
const apps = [
  ["after create", await NestFactory.create(AppModule, options)],
  ["on the express() handed over",
    await NestFactory.create(AppModule, new ExpressAdapter(handed), options)],
] as const;
settle(apps[0][1].getHttpAdapter().getInstance() as Express);
for (const [label, app] of apps) {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const row: string[] = [];
  for (const path of ["/echo", "/Echo", "/echo/"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    row.push(`${path} ${res.status}`);
    if (path === "/echo") row.push(`x-powered-by ${res.headers.get("x-powered-by")}`);
  }
  console.log(`${label.padEnd(30)} ${row.join(", ")}`);
  await app.close();
}
