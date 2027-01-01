// file: examples/5.8/lease-run.mts
// Part 1: two real processes get the same tick, with and without a lease. The parent
// plays the clock (it sends "tick") and a gate (it sends "finish"), so no timer is used.
// Part 2: the limits of a lease, with a counter for a clock and two connections to
// one file.
import { fork } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createMemoryLock, createSqliteLock, type JobLock } from "./job-lock.mts";

const [, , role, mode, file] = process.argv;

if (role === "child") {
  const lock = createSqliteLock(new DatabaseSync(file as string, { timeout: 5000 }));
  let finish: () => void = () => {};
  const gate = new Promise<void>((resolve) => { finish = resolve; });
  const tick = async (): Promise<void> => {
    const lease = mode === "lease" ? await lock.acquire("nightly", 3_600_000) : null;
    if (lease === undefined) { process.send?.("skipped"); return; }
    process.send?.("started");
    await gate;
    process.send?.("done");
    await lease?.release();
  };
  process.on("message", (m) => { if (m === "tick") void tick(); else finish(); });
  process.send?.("ready");
} else {
  const dir = mkdtempSync(path.join(tmpdir(), "lease-"));
  for (const kind of ["none", "lease"]) {
    const db = path.join(dir, `${kind}.sqlite`);
    const kids = [0, 1].map(() => fork(import.meta.filename, ["child", kind, db]));
    const seen: string[] = [];
    let wake: () => void = () => {};
    for (const k of kids) {
      k.on("message", (m) => { if (typeof m === "string") seen.push(m); wake(); });
    }
    const until = (n: number, what: (m: string) => boolean): Promise<void> =>
      new Promise((resolve) => {
        wake = () => { if (seen.filter(what).length >= n) resolve(); };
        wake();
      });
    await until(2, (m) => m === "ready");
    seen.length = 0;
    const answered = until(2, (m) => m === "started" || m === "skipped");
    for (const k of kids) k.send("tick");
    await answered;
    const started = seen.filter((m) => m === "started").length;
    const skipped = seen.filter((m) => m === "skipped").length;
    console.log(`${kind}: started ${started}, skipped ${skipped}, ` +
      `alive together ${started}`);
    const done = until(started, (m) => m === "done");
    for (const k of kids) k.send("finish");
    await done;
    await Promise.all(kids.map((k) => new Promise((r) => {
      k.once("exit", r);
      k.kill();
    })));
  }
  rmSync(dir, { recursive: true, force: true });

  async function limits(a: JobLock, b: JobLock, tick: (ms: number) => void) {
    const first = await a.acquire("nightly", 100);
    const again = await a.acquire("nightly", 100);
    const other = await b.acquire("nightly", 100);
    tick(150); // the work is longer than the lease, and nobody released
    const second = await b.acquire("nightly", 100);
    await first?.release(); // a late release by the old holder
    const afterLate = await a.acquire("nightly", 100);
    await second?.release();
    const afterRelease = await a.acquire("nightly", 100);
    return [first, again, other, second, afterLate, afterRelease]
      .map((lease) => lease !== undefined);
  }
  const lines = ["A takes the lease", "A asks again (not re-entrant)", "B while A holds",
    "B after the lease expired, A still working", "A after its own late release",
    "A after B released"];
  let clock = 0;
  const dir2 = mkdtempSync(path.join(tmpdir(), "lease-"));
  const file2 = path.join(dir2, "locks.sqlite");
  const open = (): DatabaseSync => new DatabaseSync(file2);
  const sql = await limits(createSqliteLock(open(), () => clock),
    createSqliteLock(open(), () => clock), (ms) => { clock += ms; });
  rmSync(dir2, { recursive: true, force: true });
  sql.forEach((got, i) => console.log(`${(lines[i] as string).padEnd(44)} ${got}`));
  let t = 0;
  const one = createMemoryLock(() => t); // one lock object: it knows one process only
  const memory = await limits(one, one, (ms) => { t += ms; });
  console.log("one memory lock for both callers, same answers:",
    memory.join() === sql.join());
}
