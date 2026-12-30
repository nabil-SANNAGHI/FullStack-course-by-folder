// file: examples/5.3/exercises/ex-clock/check-clock.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-clock.
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./clock.mts");
const { AppModule, AuditService, ClockModule, ClockService, ReceiptService } =
  await load<Exercise>(import.meta.dirname, "clock.mjs");

const quiet = { logger: false, abortOnError: false } as const;
const app = await NestFactory.create(AppModule, quiet).catch(() => undefined);
await test("AppModule boots", () => app !== undefined);
await test("each feature reads its own fixed time", () => {
  const receipts = app?.get(ReceiptService).clock.now();
  const audit = app?.get(AuditService).clock.now();
  return receipts === "2026-01-01" && audit === "2027-02-02";
});
await test("two registrations are two ClockService instances", () =>
  app?.get(ReceiptService).clock !== app?.get(AuditService).clock);
await app?.close();

@Module({ imports: [ClockModule.forRoot({})] })
class LiveApp {}
await test("without `fixed` the service reads the real time", async () => {
  const live = await NestFactory.create(LiveApp, quiet);
  try {
    return /^\d{4}-\d\d-\d\dT/.test(live.get(ClockService, { strict: false }).now());
  } finally {
    await live.close();
  }
});

@Module({
  imports: [ClockModule.forRootAsync({ useFactory: async () => ({ fixed: "later" }) })],
})
class AsyncApp {}
await test("forRootAsync waits for its factory", async () => {
  const later = await NestFactory.create(AsyncApp, quiet);
  try {
    return later.get(ClockService, { strict: false }).now() === "later";
  } finally {
    await later.close();
  }
});
finish(
  "ClockModule has forRoot and forRootAsync; each registration has its own options",
  "ex-clock: ConfigurableModuleBuilder, forRoot, forRootAsync, two registrations",
);
