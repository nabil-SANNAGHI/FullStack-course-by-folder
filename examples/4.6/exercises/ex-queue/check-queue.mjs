// file: examples/4.6/exercises/ex-queue/check-queue.mjs
// Usage (repository root): node examples/4.6/exercises/ex-queue/check-queue.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-queue).
import { setImmediate as tick } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { getContext, withContext } from
  "../../../../acme-orders/server/src/context/request-context.mts";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-queue` : here;
const { contextQueue } = await import(pathToFileURL(`${dir}/queue.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

// Five requests share one queue; each job reports the id it sees after a wait.
async function run(limit) {
  const queue = contextQueue(limit);
  let running = 0;
  let peak = 0;
  const seen = await Promise.all(
    [1, 2, 3, 4, 5].map((n) =>
      withContext({ requestId: `req-${n}`, tenantId: "acme" }, () =>
        queue.submit(async () => {
          const before = getContext()?.requestId;
          running++;
          peak = Math.max(peak, running);
          await tick();
          await tick();
          running--;
          return { n, before, after: getContext()?.requestId };
        })),
    ),
  );
  return { seen, peak };
}

for (const limit of [1, 2]) {
  const { seen, peak } = await run(limit);
  const wrong = seen.filter((s) => s.before !== `req-${s.n}` || s.after !== `req-${s.n}`);
  console.log(`limit ${limit}: ${wrong.length} of 5 jobs read another request's id`);
  test(`limit ${limit}: every job sees its submitter's id`, wrong.length === 0);
  test(`limit ${limit}: at most ${limit} ran at once (peak ${peak})`, peak <= limit);
}

// A failing job rejects its own promise and the queue goes on.
const queue = contextQueue(1);
const bad = queue.submit(async () => {
  throw new Error("job failed");
});
const good = queue.submit(async () => "later");
const failure = await bad.then(() => null, (error) => error);
test("a throwing job rejects its submit", failure?.message === "job failed");
test("and the next job still runs", (await good) === "later");

if (ok) console.log("PASS: each job runs in its submitter's context");
else {
  console.log("FAIL: capture AsyncLocalStorage.snapshot() in submit, run the job in it");
  process.exitCode = 1;
}
