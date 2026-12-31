// file: acme-orders/api-nest/test/nightly-export.test.mts
// The nightly export: its schedule, a tick that runs it, one run per night across
// instances, and the lease coming back after a run or a failure. No test waits for 02:00:
// a tick is fired by hand.
import "reflect-metadata";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { SchedulerRegistry } from "@nestjs/schedule";
import type { JobLock } from "../src/jobs/job-lock.mts";
import { NightlyExport } from "../src/jobs/nightly-export.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { JOB_LOCK } from "../src/tokens.mts";
import { order } from "./helpers.mts";
import { FAST, flush, startJobs } from "./jobs-helpers.mts";
import type { JobsApp } from "./jobs-helpers.mts";

const limit = { timeout: 30_000 };

async function folder(t: TestContext): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "api-nest-export-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// Orders for two tenants, placed the way a worker would: in the tenant's own box.
async function seed(app: JobsApp): Promise<void> {
  const tenants = app.moduleRef.get(TenantContext);
  const orders = app.moduleRef.get(OrdersService);
  const as = (id: string, refs: string[]) => tenants.run(async () => {
    tenants.resolve(id);
    for (const ref of refs) await orders.place(order(ref));
  });
  await as("t-acme", ["A-1", "A-2", "A-3"]);
  await as("t-globex", ["G-1"]);
}

test("the schedule is 02:00 UTC every day, whatever the machine's zone", limit,
  async (t) => {
    const zone = process.env["TZ"];
    process.env["TZ"] = "Asia/Tokyo"; // a host that is not on UTC
    t.after(() => {
      if (zone === undefined) delete process.env["TZ"];
      else process.env["TZ"] = zone;
    });
    const app = await startJobs(t);
    const job = app.moduleRef.get(SchedulerRegistry).getCronJob("nightly-export");
    assert.equal(job.cronTime.source, "0 2 * * *");
    assert.equal(job.cronTime.timeZone, "UTC");
    assert.equal(job.nextDate().toUTC().toFormat("HH:mm"), "02:00");
  });

test("a fired tick writes one file per known tenant and counts its lines", limit,
  async (t) => {
    const dir = path.join(await folder(t), "not", "yet", "there");
    const app = await startJobs(t, { jobs: { queue: FAST, exportDir: dir } });
    await seed(app);
    await app.moduleRef.get(SchedulerRegistry).getCronJob("nightly-export").fireOnTick();
    await app.until(() => app.rows.some((r) => r["msg"] === "nightly export done"));
    const done = app.rows.find((r) => r["msg"] === "nightly export done");
    assert.deepEqual(done?.["counts"], { "t-acme": 3, "t-globex": 1 });
    assert.deepEqual((await readdir(dir)).sort(), ["t-acme.ndjson", "t-globex.ndjson"]);
    const text = await readFile(path.join(dir, "t-globex.ndjson"), "utf8");
    assert.equal((JSON.parse(text.trim()) as { ref: string }).ref, "G-1");
  });

test("two instances on one lock file: one exports, the other skips and says so", limit,
  async (t) => {
    const dir = await folder(t);
    const jobs = { queue: FAST, lockFile: path.join(dir, "locks.sqlite") };
    const one = await startJobs(t, { jobs });
    const two = await startJobs(t, { jobs });
    await seed(one);
    const results = await Promise.all([one.moduleRef.get(NightlyExport).run(),
      two.moduleRef.get(NightlyExport).run()]);
    assert.equal(results.filter((result) => result !== undefined).length, 1);
    const skipped = [...one.rows, ...two.rows]
      .filter((row) => row["msg"] === "nightly export skipped");
    assert.equal(skipped.length, 1);
    assert.equal(skipped[0]?.["reason"], "lock held elsewhere");
  });

test("the same instance does not start a second run while one is going", limit,
  async (t) => {
    const app = await startJobs(t);
    await seed(app);
    const nightly = app.moduleRef.get(NightlyExport);
    const [first, second] = await Promise.all([nightly.run(), nightly.run()]);
    assert.deepEqual([first, second], [{ "t-acme": 3, "t-globex": 1 }, undefined]);
  });

test("the lease is released after a run and after a failure", limit, async (t) => {
  const app = await startJobs(t);
  const nightly = app.moduleRef.get(NightlyExport);
  await nightly.run();
  const orders = app.moduleRef.get(OrdersService);
  const original = orders.exportLines.bind(orders);
  orders.exportLines = () => { throw new Error("disk gone"); };
  await assert.rejects(nightly.run(), /disk gone/);
  assert.ok(app.rows.some((row) => row["msg"] === "nightly export failed"));
  orders.exportLines = original;
  // had the failed run kept its lease, this would skip until the lease expired
  assert.notEqual(await nightly.run(), undefined);
  const lease = await app.moduleRef.get(JOB_LOCK).acquire("nightly-export", 1_000);
  assert.ok(lease !== undefined);
});

test("the run asks for the lease nightly-export for 30 minutes, and returns it first",
  limit, async (t) => {
    const app = await startJobs(t);
    const nightly = app.moduleRef.get(NightlyExport);
    const asked: unknown[] = [];
    let released = false;
    const lock: JobLock = {
      async acquire(name, ttlMs) {
        asked.push([name, ttlMs]);
        return { async release() { await flush(); released = true; } };
      },
    };
    Object.assign(nightly, { lock });
    await nightly.run();
    assert.deepEqual(asked, [["nightly-export", 1_800_000]]);
    assert.equal(released, true); // run() waited for the release
  });
