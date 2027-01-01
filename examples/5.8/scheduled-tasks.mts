// file: examples/5.8/scheduled-tasks.mts
import "reflect-metadata";
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Cron, ScheduleModule, SchedulerRegistry } from "@nestjs/schedule";

class Gate {
  alive = 0;
  peak = 0;
  #open: () => void = () => {};
  readonly opened = new Promise<void>((resolve) => { this.#open = resolve; });
  open(): void { this.#open(); }
  async work(): Promise<void> {
    this.alive += 1;
    this.peak = Math.max(this.peak, this.alive);
    await this.opened;
    this.alive -= 1;
  }
}

const open = new Gate();
const guarded = new Gate();

@Injectable()
class Tasks {
  @Cron("0 2 * * *", { name: "nightly", timeZone: "UTC" })
  nightly(): Promise<void> { return open.work(); }

  @Cron("0 2 * * *", { name: "guarded", waitForCompletion: true })
  guarded(): Promise<void> { return guarded.work(); }
}

@Module({ imports: [ScheduleModule.forRoot()], providers: [Tasks] })
class AppModule {}

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const registry = app.get(SchedulerRegistry);
console.log("names:", [...registry.getCronJobs().keys()].sort().join(", "));
const nightly = registry.getCronJob("nightly");
const next = nightly.nextDate().toUTC().toFormat("HH:mm");
console.log("source:", nightly.cronTime.source, "next:", next);
for (const [name, gate] of [["nightly", open], ["guarded", guarded]] as const) {
  const job = registry.getCronJob(name);
  const ticks = [job.fireOnTick(), job.fireOnTick()];
  gate.open();
  await Promise.all(ticks);
  console.log(`${name}: two ticks, most runs alive at once: ${gate.peak}`);
}
await app.close();
