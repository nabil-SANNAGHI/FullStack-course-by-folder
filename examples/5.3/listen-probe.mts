// file: examples/5.3/listen-probe.mts
import { Injectable, Module } from "@nestjs/common";
import type { OnApplicationBootstrap, OnModuleInit } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

const trail: string[] = [];

@Injectable()
class Orders implements OnModuleInit, OnApplicationBootstrap {
  onModuleInit(): void {
    trail.push("onModuleInit");
  }
  onApplicationBootstrap(): void {
    trail.push("onApplicationBootstrap");
  }
}

@Module({ providers: [Orders] })
class AppModule {}

const show = (title: string): void => {
  console.log(`${title}: ${trail.length === 0 ? "none" : trail.join(",")}`);
};

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  show("after create");
  // No init() call: listen() runs init() first when it has not run yet.
  await app.listen(0, "127.0.0.1");
  show("after listen");
  console.log("listening:", app.getHttpServer().listening);
} finally {
  await app.close();
}
