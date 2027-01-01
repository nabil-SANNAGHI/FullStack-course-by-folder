// file: examples/5.8/clinic.mts
// The debugging clinic (Section 5.8.13), cases a to d (e and f are in clinic-nest.mts:
// decorators need the Nest runner). Each is run broken beside its fix. The cut copies
// it imports are those of Sections 5.8.3 (queue-cut), 5.8.4 (tenant-cut), 5.8.6
// (job-lock) and 5.8.9 (queue-bullmq). It needs a Redis server for case d (REDIS_PORT,
// as in Section 5.8.9) and no clock: the lock's clock is a counter.
import { createHash, randomUUID } from "node:crypto";
import { Queue } from "bullmq";
import { createMemoryLock } from "./job-lock.mts";
import { createBullQueue } from "./queue-bullmq.mts";
import { createMemoryQueue } from "./queue-cut.mts";
import { current, runAsTenant } from "./tenant-cut.mts";

const row = (label: string, text: string): void =>
  console.log(`${label.padEnd(36)}${text}`);

// a. A job handler that forgets runAsTenant, against the one that uses it.
const options = { concurrency: 1, attempts: 3, baseDelayMs: 1, maxDelayMs: 4 };
for (const careful of [false, true]) {
  const queue = createMemoryQueue(options);
  queue.process("receipt", async (job) =>
    careful ? runAsTenant(job, async () => current()) : current());
  await queue.add("receipt", { tenant: careful ? "acme" : undefined }, { jobId: "j1" });
  await queue.drain();
  const job = await queue.get("j1");
  const why = job?.failedReason ?? `result ${String(job?.result)}`;
  row(`a. ${careful ? "runAsTenant" : "handler forgets"}`,
    `${job?.state}: ${why}`);
  await queue.close();
}

// b. The claim after an await, against the claim before it: 20 requests, one key.
async function twenty(late: boolean): Promise<string> {
  const claims = new Map<string, string>();
  const submit = async (): Promise<boolean> => {
    if (claims.has("k")) return false; // a replay
    if (late) await Promise.resolve(); // the bug: an await before the claim
    claims.set("k", randomUUID());
    return true;
  };
  const made = await Promise.all(Array.from({ length: 20 }, submit));
  return `${made.filter(Boolean).length} job(s) from 20 requests`;
}
row("b. await before the claim", await twenty(true));
row("b. claim, then await", await twenty(false));

// c. A lease shorter than the work (a counter for the clock), against a longer one.
for (const ttl of [100, 1000]) {
  let clock = 0;
  const lock = createMemoryLock(() => clock);
  const first = await lock.acquire("nightly", ttl);
  clock += 150; // the first run is still working
  const second = await lock.acquire("nightly", ttl);
  row(`c. lease ${ttl}, work 150`,
    `second run starts: ${second !== undefined}`);
  await first?.release();
  await second?.release();
}

// d. A custom jobId with a colon, against the adapter's hashed id.
const connection = { host: "127.0.0.1", port: Number(process.env["REDIS_PORT"]) };
const name = `clinic-${String(process.pid)}`;
const raw = new Queue(name, { connection });
await raw.add("import", {}, { jobId: "t-acme:key-1" })
  .catch((error: unknown) => row("d. jobId with a colon", (error as Error).message));
await raw.close();
const bull = createBullQueue({ name: `${name}-b`, connection, ...options });
const id = createHash("sha256").update("t-acme:key-1").digest("hex").slice(0, 32);
await bull.add("import", {}, { jobId: "t-acme:key-1" });
const kept = (await bull.get(id)) !== undefined;
row("d. the adapter's hashed id", `stored under the hash: ${kept}`);
await bull.close();
