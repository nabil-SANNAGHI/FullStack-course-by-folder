// file: examples/5.5/handler-observable.mts
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { AddressInfo } from "node:net";
import { of } from "rxjs";

@Controller("numbers")
class Numbers {
  @Get() numbers() { return of(1, 2, 3); }
  @Get("promise") async promised(): Promise<number> { return 7; }
}
@Module({ controllers: [Numbers] })
class App {}

const app = await NestFactory.create(App, { logger: false, abortOnError: false });
await app.listen(0, "127.0.0.1");
const { port } = app.getHttpServer().address() as AddressInfo;
try {
  for (const path of ["/numbers", "/numbers/promise"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(`${path} -> ${res.status} ${await res.text()}`);
  }
} finally {
  await app.close();
}
