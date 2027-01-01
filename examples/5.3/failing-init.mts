// file: examples/5.3/failing-init.mts
import { Injectable, Module } from "@nestjs/common";
import type { OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

const ran = new Set<string>();

@Injectable()
class Good implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): void {
    ran.add("Good.onModuleInit");
  }
  onModuleDestroy(): void {
    ran.add("Good.onModuleDestroy");
  }
}

@Injectable()
class Bad implements OnModuleInit, OnModuleDestroy {
  onModuleInit(): void {
    ran.add("Bad.onModuleInit");
    throw new Error("cannot open the resource");
  }
  onModuleDestroy(): void {
    ran.add("Bad.onModuleDestroy");
  }
}

@Module({ providers: [Good, Bad] })
class AppModule {}

const show = (title: string): void => {
  console.log(`${title}: ${[...ran].sort().join(", ") || "nothing"}`);
  ran.clear();
};

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  await app.init();
  console.log("init resolved");
} catch (error) {
  console.log("init rejected:", (error as Error).message);
}
show("hooks run by init");
await app.close();
show("hooks run by close");
