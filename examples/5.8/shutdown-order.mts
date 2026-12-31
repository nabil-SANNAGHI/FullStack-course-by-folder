// file: examples/5.8/shutdown-order.mts
// Which Nest hook may close a queue (Section 5.8.10). DataModule closes its sqlite
// handle in onModuleDestroy, as in Section 5.7.3. The queue's job still needs that
// handle when shutdown starts: the gate stands for the job's remaining work, and the
// queue's close() opens it and waits for the job. Only the hook that calls close()
// changes between the two runs.
import "reflect-metadata";
import { Global, Inject, Injectable, Module } from "@nestjs/common";
import type { BeforeApplicationShutdown, OnModuleDestroy } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DatabaseSync } from "node:sqlite";

const DB = Symbol("DB");
type Hook = "onModuleDestroy" | "beforeApplicationShutdown";

async function run(hook: Hook): Promise<void> {
  const order: string[] = [];
  let outcome = "job did not finish";

  @Injectable()
  class DbCloser implements OnModuleDestroy {
    readonly db: DatabaseSync;
    constructor(@Inject(DB) db: DatabaseSync) { this.db = db; }
    onModuleDestroy(): void { order.push("data closes the db"); this.db.close(); }
  }
  @Global()
  @Module({
    providers: [
      { provide: DB, useFactory: () => new DatabaseSync(":memory:") },
      DbCloser,
    ],
    exports: [DB],
  })
  class DataModule {}

  @Injectable()
  class Queue implements OnModuleDestroy, BeforeApplicationShutdown {
    readonly db: DatabaseSync;
    open: () => void = () => undefined;
    job: Promise<void> | undefined;
    constructor(@Inject(DB) db: DatabaseSync) { this.db = db; }
    start(): void {
      const gate = new Promise<void>((resolve) => { this.open = resolve; });
      this.job = gate.then(() => {
        try { this.db.exec("SELECT 1"); outcome = "job used the db: ok"; }
        catch (e) { outcome = `job used the db: ${(e as { code?: string }).code}`; }
      });
    }
    async close(name: string): Promise<void> {
      order.push(`queue close() in ${name}`);
      this.open();
      await this.job;
    }
    onModuleDestroy(): Promise<void> | void {
      if (hook === "onModuleDestroy") return this.close("onModuleDestroy");
    }
    beforeApplicationShutdown(): Promise<void> | void {
      if (hook === "beforeApplicationShutdown") return this.close(hook);
    }
  }
  @Module({ imports: [DataModule], providers: [Queue] })
  class JobsModule {}
  @Module({ imports: [JobsModule] })
  class AppModule {}

  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  app.get(Queue, { strict: false }).start();
  await app.close();
  console.log(`close in ${hook}:\n  ${order.join("\n  ")}\n  ${outcome}`);
}

await run("onModuleDestroy");
await run("beforeApplicationShutdown");
