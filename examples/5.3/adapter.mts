// file: examples/5.3/adapter.mts
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";

@Controller("hello")
class HelloController {
  @Get()
  hello(): string {
    return "hi";
  }
}

@Module({ controllers: [HelloController] })
class AppModule {}

const require = createRequire(import.meta.url);
const adapterPackage = require.resolve("@nestjs/platform-express/package.json");
const express = createRequire(adapterPackage)("express/package.json") as {
  version: string;
};

const app = await NestFactory.create(AppModule, {
  logger: false,
  abortOnError: false,
});
try {
  const adapter = app.getHttpAdapter();
  const server = app.getHttpServer();
  console.log("adapter:", adapter.getType(), adapter.constructor.name);
  console.log("Express under the adapter:", express.version);
  console.log("getInstance() has use:", typeof adapter.getInstance().use);
  console.log("listening after create:", server.listening);
  await app.init();
  console.log("listening after init:", server.listening);
  await app.listen(0, "127.0.0.1");
  console.log("listening after listen:", server.listening);
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/hello`);
  console.log(res.status, res.headers.get("x-powered-by"));
} finally {
  await app.close();
}
