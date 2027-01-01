// file: examples/5.3/lifecycle.mts
import { Injectable, Module } from "@nestjs/common";
import type {
  BeforeApplicationShutdown,
  OnApplicationBootstrap,
  OnApplicationShutdown,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

const trail: string[] = [];
let slowDone = false;

abstract class Traced
  implements
    OnModuleInit,
    OnApplicationBootstrap,
    OnModuleDestroy,
    BeforeApplicationShutdown,
    OnApplicationShutdown
{
  async onModuleInit(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 20));
    slowDone = true;
    trail.push("onModuleInit");
  }
  onApplicationBootstrap(): void {
    trail.push(`onApplicationBootstrap (slow hook done: ${slowDone})`);
  }
  onModuleDestroy(): void {
    trail.push("onModuleDestroy");
  }
  beforeApplicationShutdown(signal?: string): void {
    trail.push(`beforeApplicationShutdown (signal ${String(signal)})`);
  }
  onApplicationShutdown(signal?: string): void {
    trail.push(`onApplicationShutdown (signal ${String(signal)})`);
  }
}

@Injectable()
class Orders extends Traced {}
@Injectable()
class Invoices extends Traced {}
@Module({ providers: [Invoices], exports: [Invoices] })
class BillingModule {}
@Module({ imports: [BillingModule], providers: [Orders] })
class AppModule {}

// Which hook names ran, in the order the first of each ran, with how many calls.
const flush = (title: string): void => {
  const counts = new Map<string, number>();
  for (const name of trail.splice(0)) counts.set(name, (counts.get(name) ?? 0) + 1);
  console.log(`${title}: ${counts.size === 0 ? "no hook" : ""}`.trimEnd());
  for (const [name, n] of counts) console.log(`  ${name} x${n}`);
};

const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
try {
  flush("after create");
  await app.init();
  flush("after init");
  console.log("listening after init:", app.getHttpServer().listening);
  await app.listen(0, "127.0.0.1");
  flush("after listen");
  console.log("listening after listen:", app.getHttpServer().listening);
} finally {
  await app.close();
}
flush("after close");
