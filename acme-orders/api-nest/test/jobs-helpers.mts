// file: acme-orders/api-nest/test/jobs-helpers.mts
// Shared by the tests of Chapter 5.8: a gate to hold a job, a hook that opens gates when
// a test ends, a yield that lets every pending promise settle, a wait for a logged event
// (no clock in either), and the real pipeline, DataModule, OrdersModule and JobsModule
// over an adapter of the test's choice.
import type { AddressInfo } from "node:net";
import type { TestContext } from "node:test";
import { setImmediate as flush } from "node:timers/promises";
import { Test } from "@nestjs/testing";
import type { TestingModule } from "@nestjs/testing";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import type { AdapterName } from "../src/data/data.module.mts";
import type { JobQueue } from "../src/jobs/job-queue.mts";
import { JobsModule } from "../src/jobs/jobs.module.mts";
import type { JobsOptions } from "../src/jobs/jobs.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { JOB_QUEUE } from "../src/tokens.mts";
import { TOKEN, rowsLogger } from "./helpers.mts";
import type { Row } from "./helpers.mts";

export { flush };

// A promise a test opens by hand: it stands for the work a job has not finished.
export interface Gate {
  readonly opened: Promise<void>;
  open(): void;
}

export function gate(): Gate {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => { open = resolve; });
  return { opened, open };
}

// Opens the gates when the test ends, before the app closes (hooks run in the order they
// are registered, so call this before `startJobs`): a failed assertion must not leave a
// job held, as close() waits for it.
export const opens = (t: TestContext, ...gates: Gate[]): void =>
  t.after(() => { for (const g of gates) g.open(); });

// Resolves when `check` holds, tested again every time the logger writes a row: the
// wait is for an event, never for a clock time and never a poll.
function watched(rows: Row[]): (check: () => boolean) => Promise<void> {
  const waiters = new Set<() => void>();
  const push = rows.push.bind(rows);
  rows.push = (...items: Row[]): number => {
    const length = push(...items);
    for (const waiter of [...waiters]) waiter();
    return length;
  };
  return (check) => new Promise<void>((resolve) => {
    const test = (): void => {
      if (!check()) return;
      waiters.delete(test);
      resolve();
    };
    waiters.add(test);
    test();
  });
}

export interface JobsApp {
  readonly base: string;
  readonly rows: Row[];
  readonly until: (check: () => boolean) => Promise<void>;
  readonly queue: JobQueue;
  readonly moduleRef: TestingModule;
}

interface Options {
  readonly adapter?: AdapterName;
  readonly jobs?: JobsOptions;
}

// Tries come back after 1 to 2 ms, so a test never waits for a backoff.
export const FAST = {
  concurrency: 2, attempts: 3, baseDelayMs: 1, maxDelayMs: 2,
} as const;

export async function startJobs(t: TestContext, options: Options = {}): Promise<JobsApp> {
  const { adapter = "memory", jobs = { queue: FAST } } = options;
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env: { API_TOKEN: TOKEN }, logger }),
      DataModule.register({ adapter }),
      OrdersModule,
      JobsModule.register(jobs),
      PipelineModule,
    ],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false, bodyParser: true });
  t.after(() => app.close(), { timeout: 10_000 }); // a hung close fails, it does not hang
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  const queue = moduleRef.get(JOB_QUEUE);
  return { base, rows, until: watched(rows), queue, moduleRef };
}
