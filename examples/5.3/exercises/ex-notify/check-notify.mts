// file: examples/5.3/exercises/ex-notify/check-notify.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-notify.
import { NestFactory } from "@nestjs/core";
import { boots, finish, load, test } from "../harness.mts";

type Exercise = typeof import("./notify.mts");
const { ReportModule, ReportService, reportWithFake, sent } =
  await load<Exercise>(import.meta.dirname, "notify.mjs");

await test("ReportModule boots (NotificationModule exports the service)", () =>
  boots(ReportModule));
await test("the real service answers through ReportService", async () => {
  sent.length = 0;
  const app = await NestFactory.create(ReportModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    return app.get(ReportService).run() === "report: sent to ana" && sent.length === 1;
  } finally {
    await app.close();
  }
});
await test("reportWithFake answers through the fake", async () => {
  return (await reportWithFake()) === "report: fake";
});
await test("the real service did not run in the test", async () => {
  sent.length = 0;
  await reportWithFake();
  return sent.length === 0;
});
finish(
  "the module exports the service; the test replaces it with overrideProvider",
  "ex-notify: export the service, then test ReportService with a fake",
);
