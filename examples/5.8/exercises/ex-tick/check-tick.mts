// file: examples/5.8/exercises/ex-tick/check-tick.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-tick. No timer, no clock:
// the cron is fired by hand with `fireOnTick()`; an `@Interval` cannot be, so the
// check calls the guard and the `poll()` method directly. It therefore proves the
// guard, the wiring of `poll()` through it and the name of the registered interval;
// it does not prove that Nest calls `poll()` when the interval elapses.
import "reflect-metadata";
// A cron without its `timeZone` follows the machine's zone: pin one that is not UTC, so
// the 02:00 UTC test below cannot pass by the luck of the machine's setting.
process.env["TZ"] = "Asia/Tokyo";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ScheduleModule, SchedulerRegistry } from "@nestjs/schedule";
import { finish, flush, gate, load, test } from "../harness.mts";

type Exercise = typeof import("./ticks.mts");
const { Ticks, TickWork, guardTick } =
  await load<Exercise>(import.meta.dirname, "ticks.mjs");

// A work object that holds each call on a gate, or throws, and counts.
class Work extends TickWork {
  readonly held = gate();
  mode: "hold" | "throw" | "ok" = "hold";
  readonly calls: string[] = [];
  alive = 0;
  peak = 0;
  async #run(name: string): Promise<void> {
    this.calls.push(name);
    this.alive += 1;
    this.peak = Math.max(this.peak, this.alive);
    try {
      if (this.mode === "throw") throw new Error("boom");
      if (this.mode === "hold") await this.held.opened;
    } finally {
      this.alive -= 1;
    }
  }
  report(): Promise<void> { return this.#run("report"); }
  poll(): Promise<void> { return this.#run("poll"); }
  get started(): number { return this.calls.length; }
}

type App = Awaited<ReturnType<typeof boot>>;
async function inApp(work: Work, use: (app: App) => Promise<boolean>) {
  const app = await boot(work);
  try {
    return await use(app);
  } finally {
    await app.close();
  }
}
function boot(work: Work) {
  @Module({
    imports: [ScheduleModule.forRoot()],
    providers: [Ticks, { provide: TickWork, useValue: work }],
  })
  class TestModule {}
  return NestFactory.createApplicationContext(TestModule, { logger: false });
}
const settled = async (work: Promise<unknown>): Promise<boolean> => {
  let done = false;
  void work.then(() => { done = true; }, () => { done = true; });
  await flush();
  return done;
};

await test("guard: a call during a run does nothing and resolves at once", async () => {
  const work = new Work();
  const guarded = guardTick(() => work.poll(), () => {});
  const first = guarded();
  const second = guarded();
  const secondDone = await settled(second);
  work.held.open();
  await first;
  return secondDone && work.started === 1;
});

await test("guard: after a run ends the next call runs", async () => {
  const work = new Work();
  work.mode = "ok";
  const guarded = guardTick(() => work.poll(), () => {});
  await guarded();
  await guarded();
  return work.started === 2;
});

await test("guard: a rejection goes to onError and the tick resolves", async () => {
  const work = new Work();
  work.mode = "throw";
  const seen: unknown[] = [];
  const guarded = guardTick(() => work.poll(), (error) => { seen.push(error); });
  await guarded();
  return seen.length === 1 && (seen[0] as Error).message === "boom";
});

await test("guard: after a rejection the next call runs again", async () => {
  const work = new Work();
  work.mode = "throw";
  const guarded = guardTick(() => work.poll(), () => {});
  await guarded();
  await guarded();
  return work.started === 2;
});

await test("guard: a function that throws before it returns a promise is caught",
  async () => {
    const seen: unknown[] = [];
    const guarded = guardTick((): Promise<void> => {
      throw new Error("sync");
    }, (error) => { seen.push(error); });
    await guarded();
    await guarded();
    return seen.length === 2;
  });

await test("interval: `poll` is registered by name and goes through the guard",
  async () => inApp(new Work(), async (app) => {
    const names = [...app.get(SchedulerRegistry).getIntervals()];
    const work = app.get(TickWork) as Work;
    const ticks = app.get(Ticks);
    const first = ticks.poll();
    const second = ticks.poll(); // the overlap the interval would meet
    const secondDone = await settled(second);
    work.held.open();
    await first;
    return names.join() === "poll" && secondDone && work.calls.join() === "poll";
  }));

await test("interval: a poll that throws is kept in `errors`, not thrown",
  async () => inApp(new Work(), async (app) => {
    const work = app.get(TickWork) as Work;
    work.mode = "throw";
    const ticks = app.get(Ticks);
    await ticks.poll();
    await ticks.poll();
    return ticks.errors.length === 2 && work.calls.join() === "poll,poll";
  }));

await test("cron: two ticks fired by hand, one report running at a time",
  async () => inApp(new Work(), async (app) => {
    const work = app.get(TickWork) as Work;
    const job = app.get(SchedulerRegistry).getCronJob("report");
    const ticks = [job.fireOnTick(), job.fireOnTick()];
    await flush();
    work.held.open();
    await Promise.all(ticks);
    return work.peak === 1 && work.calls.join() === "report";
  }));

await test("cron: the report is named, and its next run is at 02:00 UTC",
  async () => inApp(new Work(), async (app) => {
    const registry = app.get(SchedulerRegistry);
    const next = registry.getCronJob("report").nextDate();
    return [...registry.getCronJobs().keys()].join() === "report"
      && next.zoneName === "UTC" && next.toFormat("HH:mm") === "02:00";
  }));

await test("cron: after a report that throws, the next tick still runs",
  async () => inApp(new Work(), async (app) => {
    const work = app.get(TickWork) as Work;
    work.mode = "throw";
    const job = app.get(SchedulerRegistry).getCronJob("report");
    await job.fireOnTick();
    await job.fireOnTick();
    return work.calls.join() === "report,report";
  }));

finish("the guard skips an overlap and survives an error; the cron waits",
  "ex-tick: guardTick, and waitForCompletion on the report cron");
