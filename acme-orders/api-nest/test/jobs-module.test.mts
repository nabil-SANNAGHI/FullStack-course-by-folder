// file: acme-orders/api-nest/test/jobs-module.test.mts
// How the host reaches the jobs: the `jobs` option of AppModule adds a queue and a lock,
// and the queue options it carries are the queue's.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module.mts";
import { AppError } from "acme-orders";
import { EXPORT_DIR, JOB_LOCK, JOB_QUEUE } from "../src/tokens.mts";
import { TOKEN, tempDir } from "./helpers.mts";
import { FAST, flush, gate, opens, startJobs } from "./jobs-helpers.mts";

const limit = { timeout: 30_000 };

test("without the jobs option the app has no queue and no lock; with it, both", limit,
  async (t) => {
    const env = { API_TOKEN: TOKEN, DATA_DIR: await tempDir(t) };
    const compile = async (jobs?: object) => {
      const options = { env, adapter: "memory", ...(jobs ? { jobs } : {}) } as const;
      const moduleRef = await Test.createTestingModule({
        imports: [AppModule.register(options)],
      }).compile();
      t.after(() => moduleRef.close());
      return moduleRef;
    };
    const plain = await compile();
    assert.throws(() => plain.get(JOB_QUEUE, { strict: false }), /could not find/);
    assert.throws(() => plain.get(JOB_LOCK, { strict: false }), /could not find/);
    const jobs = await compile({ exportDir: "/exports" });
    assert.equal(typeof jobs.get(JOB_QUEUE, { strict: false }).add, "function");
    assert.equal(typeof jobs.get(JOB_LOCK, { strict: false }).acquire, "function");
    assert.equal(jobs.get(EXPORT_DIR, { strict: false }), "/exports"); // it got in
  });

test("the queue options of the host are the queue's: one loop runs one job at a time",
  limit, async (t) => {
    const hold = gate();
    opens(t, hold);
    const one = { queue: { ...FAST, concurrency: 1 } };
    const { queue } = await startJobs(t, { jobs: one });
    let started = 0;
    queue.process("hold", async () => { started += 1; await hold.opened; });
    await queue.add("hold", 1);
    await queue.add("hold", 2);
    await flush();
    assert.equal(started, 1);
    hold.open();
    await queue.drain();
    assert.equal(started, 2);
  });

test("the default queue runs two jobs at a time", limit, async (t) => {
  const hold = gate();
  opens(t, hold);
  const { queue } = await startJobs(t, { jobs: {} });
  let started = 0;
  queue.process("hold", async () => { started += 1; await hold.opened; });
  for (let n = 0; n < 3; n += 1) await queue.add("hold", n);
  await flush();
  assert.equal(started, 2);
  hold.open();
  await queue.drain();
});

test("the default queue tries a job three times, waiting 100 ms and then 200 ms",
  limit, async (t) => {
    const { queue } = await startJobs(t, { jobs: { queue: { random: () => 1 } } });
    t.mock.timers.enable({ apis: ["setTimeout"] });
    try {
      let tries = 0;
      queue.process("down", async () => {
        tries += 1;
        throw new AppError("SUPPLIER_UNAVAILABLE", "down", { retryable: true });
      });
      const { id } = await queue.add("down", {});
      const afterTick = async (ms: number): Promise<number> => {
        t.mock.timers.tick(ms);
        await flush();
        return tries;
      };
      await flush();
      assert.deepEqual([tries, await afterTick(99), await afterTick(1)], [1, 1, 2]);
      assert.deepEqual([await afterTick(199), await afterTick(1)], [2, 3]);
      await queue.drain(); // a fourth try would leave it waiting for a third backoff
      const job = await queue.get(id);
      assert.deepEqual([job?.state, job?.attempts], ["failed", 3]);
    } finally {
      t.mock.timers.reset(); // the app closes on the real clock
    }
  });
