// file: examples/5.3/shutdown-child.mts
import { Injectable, Module } from "@nestjs/common";
import type { OnApplicationShutdown, OnModuleDestroy } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

@Injectable()
class Store implements OnModuleDestroy, OnApplicationShutdown {
  onModuleDestroy(): void {
    console.log("store closed (onModuleDestroy)");
  }
  onApplicationShutdown(signal?: string): void {
    console.log(`onApplicationShutdown, signal ${String(signal)}`);
  }
}

@Module({ providers: [Store] })
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
if (process.argv[2] === "with-hooks") app.enableShutdownHooks(["SIGTERM"]);
await app.listen(0, "127.0.0.1");
console.log("ready");
