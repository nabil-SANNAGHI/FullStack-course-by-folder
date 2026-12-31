// file: examples/5.8/queued-import.mts
// The same import as a job. `tinyQueue` is a stand-in that keeps this section's example
// short (Section 5.8.3 builds the real queue): it runs each job once, at once, with no
// retry. The endpoint adds a job and answers 202; the worker does the saving.
import { createServer } from "node:http";
import { setImmediate as tick } from "node:timers/promises";
import type { AddOptions, Job, JobHandler, JobInfo, JobQueue } from "./job-queue.mts";
import { makeOrder } from "./order-cut.mts";

function tinyQueue(): JobQueue {
  const jobs = new Map<string, JobInfo>();
  const handlers = new Map<string, JobHandler>();
  const runs: Promise<void>[] = [];
  const run = async (job: Job): Promise<void> => {
    await tick();
    jobs.set(job.id, { ...job, state: "active", attempts: 1 });
    try {
      const result = await handlers.get(job.name)?.(job);
      jobs.set(job.id, { ...job, state: "completed", attempts: 1, result });
    } catch (error) {
      const failedReason = error instanceof Error ? error.message : String(error);
      jobs.set(job.id, { ...job, state: "failed", attempts: 1, failedReason });
    }
  };
  return {
    async add<D>(name: string, data: D, options?: AddOptions): Promise<JobInfo<D>> {
      const id = options?.jobId ?? `job-${jobs.size + 1}`;
      const known = jobs.get(id);
      if (known !== undefined) return known as JobInfo<D>;
      const info: JobInfo<D> = { id, name, data, state: "waiting", attempts: 0 };
      jobs.set(id, info);
      runs.push(run(info));
      return info;
    },
    process: <D,>(name: string, handler: JobHandler<D>) => {
      handlers.set(name, handler as JobHandler);
    },
    get: async (id) => jobs.get(id),
    failed: async () => [...jobs.values()].filter((j) => j.state === "failed"),
    drain: async () => void (await Promise.all(runs)),
    close: async () => void (await Promise.all(runs)),
  };
}

interface ImportData {
  readonly feed: string;
  readonly refs: readonly string[];
}

const saved: string[] = [];
const events: string[] = [];
const waiting: (() => void)[] = [];
const pause = (): Promise<void> => new Promise((resolve) => waiting.push(resolve));
const go = async (): Promise<void> => {
  while (waiting.length === 0) await tick();
  waiting.shift()?.();
  await tick();
};

const queue = tinyQueue();
queue.process<ImportData>("import", async (job) => {
  events.push(`ran ${job.id}`);
  for (const ref of job.data.refs) {
    await pause();
    saved.push(makeOrder(ref).ref);
  }
  return `imported ${saved.length}`;
});

const server = createServer(async (req, res) => {
  const found = /^\/imports\/(.+)$/.exec(req.url ?? "");
  if (req.method === "GET" && found !== null) {
    const job = await queue.get(found[1] ?? "");
    res.statusCode = job === undefined ? 404 : 200;
    const body = job === undefined ? null : { state: job.state, result: job.result };
    res.end(JSON.stringify(body));
    return;
  }
  req.resume();
  const data: ImportData = { feed: "feed-7", refs: ["PO-1", "PO-2", "PO-3"] };
  const job = await queue.add("import", data, { jobId: data.feed });
  events.push(`accepted ${job.id}`);
  res.statusCode = 202;
  res.end(JSON.stringify({ id: job.id, state: job.state }));
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
if (address === null || typeof address === "string") throw new Error("no port");
const base = `http://127.0.0.1:${address.port}/imports`;
const call = (path: string, method: string): Promise<Response> =>
  fetch(`${base}${path}`, { method, signal: AbortSignal.timeout(10_000) });

try {
  for (const attempt of [1, 2]) {
    const answer = await call("", "POST");
    const text = await answer.text();
    console.log(`POST ${attempt}:`, answer.status, text, "saved:", saved.length);
  }
  for (let i = 0; i < 3; i++) await go();
  await queue.drain();
  const status = await call("/feed-7", "GET");
  console.log("GET /imports/feed-7:", status.status, await status.text());
  console.log("saved:", saved.join(","));
  console.log("events:", events.join(", "));
} finally {
  server.close();
  server.closeAllConnections();
}
