// file: examples/5.8/clinic-nest.mts
// The debugging clinic (Section 5.8.13), cases e and f: a cron tick that overlaps itself
// and a listener that throws. Run with scripts/run-nest-example.mjs; no clock: the
// ticks are fired by hand.
import "reflect-metadata";
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { EventEmitter2, EventEmitterModule, OnEvent } from "@nestjs/event-emitter";
import { Cron, ScheduleModule, SchedulerRegistry } from "@nestjs/schedule";

const row = (label: string, text: string): void =>
  console.log(`${label.padEnd(36)}${text}`);

// e, f. One Nest context: a cron tick that overlaps itself, and a listener that throws.
let alive = 0;
let peak = 0;
const work = async (): Promise<void> => {
  alive += 1;
  peak = Math.max(peak, alive);
  await Promise.resolve();
  alive -= 1;
};

@Injectable()
class Tasks {
  @Cron("0 2 * * *", { name: "plain" })
  plain(): Promise<void> { return work(); }

  @Cron("0 2 * * *", { name: "guarded", waitForCompletion: true })
  guarded(): Promise<void> { return work(); }

  @OnEvent("order.quiet")
  quiet(): void { throw new Error("receipt failed"); }

  @OnEvent("order.loud", { suppressErrors: false })
  loud(): void { throw new Error("receipt failed"); }
}

@Module({
  imports: [ScheduleModule.forRoot(), EventEmitterModule.forRoot()],
  providers: [Tasks],
})
class AppModule {}

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const registry = app.get(SchedulerRegistry);
for (const name of ["plain", "guarded"]) {
  peak = 0;
  const job = registry.getCronJob(name);
  await Promise.all([job.fireOnTick(), job.fireOnTick()]);
  row(`e. cron "${name}", two ticks`, `most runs at once: ${peak}`);
}
const bus = app.get(EventEmitter2);
row("f. emit, default",
  `returned ${bus.emit("order.quiet", {})}; the logger is off, so no line`);
row("f. emitAsync, suppressErrors off",
  `rejects: ${await bus.emitAsync("order.loud", {}).catch(String)}`);
await app.close();
