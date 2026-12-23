// file: acme-orders/server/test/cluster-main.test.mts
import assert from "node:assert/strict";
import cluster from "node:cluster";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { runPrimary, workerCount } from "../src/cluster/cluster-main.mts";
import type { ClusterLike, WorkerLike } from "../src/cluster/cluster-main.mts";
import { createRestartPolicy } from "../src/cluster/restart-policy.mts";
import { ConfigError } from "../src/config.mts";
import { createLogger } from "../src/log/logger.mts";
import type { Fields } from "../src/log/logger.mts";
import { EXIT_CONFIG } from "../src/process-handlers.mts";

// A hung real cluster fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };
const policyOptions = { maxRestarts: 2, windowMs: 1_000, backoffMs: 10 };

class FakeWorker extends EventEmitter implements WorkerLike {
  exitedAfterDisconnect = false;
  readonly id: number;
  readonly process: { readonly pid: number };
  constructor(id: number) {
    super();
    this.id = id;
    this.process = { pid: 1_000 + id };
  }
}

// An emitter that forks nothing: the test says when a worker exits.
class FakeCluster extends EventEmitter implements ClusterLike {
  readonly forked: FakeWorker[] = [];
  fork(): FakeWorker {
    const worker = new FakeWorker(this.forked.length + 1);
    this.forked.push(worker);
    return worker;
  }
  exit(worker: FakeWorker, code: number | null, signal: string | null = null) {
    this.emit("exit", worker, code, signal);
  }
}

// The delay is recorded, not waited for; the test runs a restart with `fire()`. With
// `realDelay`, the primary's own timer runs instead, on the test's mock clock.
function primary(workers = 2, realDelay = false) {
  const fake = new FakeCluster();
  const lines: Fields[] = [];
  const log = createLogger({
    sink: (line) => void lines.push(JSON.parse(line) as Fields),
  });
  const clock = { ms: 0 };
  const delays: { ms: number; run: () => void; cancelled: boolean }[] = [];
  const giveUps: string[] = [];
  const stop = runPrimary({
    cluster: fake,
    workers,
    policy: createRestartPolicy(policyOptions),
    log,
    now: () => clock.ms,
    delay: realDelay ? undefined : (ms, run) => {
      const entry = { ms, run, cancelled: false };
      delays.push(entry);
      return () => void (entry.cancelled = true);
    },
    onGiveUp: (reason) => void giveUps.push(reason),
  });
  const fire = (): void => void delays.shift()?.run();
  return { fake, lines, delays, giveUps, stop, fire, clock };
}

test("the worker count defaults to one, is capped and rejects bad text", () => {
  assert.equal(workerCount(undefined, 4), 1);
  assert.equal(workerCount("3", 4), 3);
  assert.equal(workerCount("8", 4), 4);
  for (const bad of ["", "0", "-1", "+2", "2.5", "two", " 2"]) {
    assert.throws(() => workerCount(bad, 4), (error: unknown) =>
      error instanceof ConfigError && error.names.join() === "WORKERS");
  }
  const { fake } = primary(3);
  assert.equal(fake.forked.length, 3);
});

test("a crash restarts the worker after the delay, not before", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] }); // the primary's own timer, mocked
  const { fake, lines, clock } = primary(2, true);
  fake.exit(fake.forked[0] as FakeWorker, null, "SIGKILL");
  t.mock.timers.tick(9);
  assert.equal(fake.forked.length, 2); // the delay is 10 ms: not yet
  t.mock.timers.tick(1);
  assert.equal(fake.forked.length, 3);
  const msg = (name: string) => lines.find((line) => line["msg"] === name);
  assert.equal(msg("worker started")?.["pid"], 1_001);
  const exited = msg("worker exited");
  assert.equal(exited?.["level"], "warn");
  assert.equal(exited?.["worker"], 1);
  assert.equal(exited?.["pid"], 1_001);
  assert.equal(exited?.["signal"], "SIGKILL");
  assert.equal(exited?.["restartInMs"], 10);
  // Five seconds later (the window is one), the next crash is a first crash again.
  clock.ms = 5_000;
  fake.exit(fake.forked[2] as FakeWorker, 1);
  t.mock.timers.tick(10);
  assert.equal(fake.forked.length, 4);
});

test("a crash loop ends in onGiveUp and no more forks", () => {
  const { fake, lines, delays, giveUps, fire } = primary(1);
  for (let crash = 0; crash < 2; crash++) {
    fake.exit(fake.forked.at(-1) as FakeWorker, 1);
    fire();
  }
  assert.equal(fake.forked.length, 3);
  fake.exit(fake.forked.at(-1) as FakeWorker, 1); // the third crash is over the limit
  assert.deepEqual(giveUps, ["crash loop"]);
  assert.equal(lines.at(-1)?.["level"], "error");
  assert.equal(lines.at(-1)?.["reason"], "crash loop");
  assert.equal(fake.forked.length, 3);
  assert.equal(delays.length, 0);
  assert.equal(fake.listenerCount("exit"), 0);
  fake.exit(fake.forked[0] as FakeWorker, 1); // nobody listens any more
  assert.deepEqual(giveUps, ["crash loop"]);
});

test("EXIT_CONFIG and a planned exit are never restarted", () => {
  const { fake, lines, delays, giveUps } = primary(2);
  const planned = fake.forked[0] as FakeWorker;
  planned.exitedAfterDisconnect = true;
  fake.exit(planned, 0);
  assert.equal(fake.forked.length, 2);
  assert.equal(delays.length, 0);
  assert.deepEqual(giveUps, []);
  assert.ok(lines.some((line) => line["msg"] === "worker left"));
  fake.exit(fake.forked[1] as FakeWorker, EXIT_CONFIG);
  assert.deepEqual(giveUps, ["invalid configuration"]);
  assert.equal(fake.forked.length, 2);
});

test("stop cancels a pending restart and removes the listener", () => {
  const { fake, delays, stop, fire } = primary(1);
  fake.exit(fake.forked[0] as FakeWorker, 1);
  assert.equal(delays.length, 1);
  stop();
  assert.equal(delays[0]?.cancelled, true);
  assert.equal(fake.listenerCount("exit"), 0);
  fire(); // even a timer that still fires starts nothing
  assert.equal(fake.forked.length, 1);
});

// The one real cluster. cluster.setupPrimary changes global state; that is safe here
// because node --test runs every test file in its own process, and it is not undone.
test("a real cluster of crashers gives up", limit, async (t: TestContext) => {
  const fixture = fileURLToPath(
    new URL("./fixtures/cluster-crasher.mts", import.meta.url),
  );
  cluster.setupPrimary({ exec: fixture, args: ["1"], silent: true });
  const forks: number[] = [];
  const lines: Fields[] = [];
  cluster.on("fork", (worker) => void forks.push(worker.id));
  let stop = (): void => {};
  t.after(() => {
    stop();
    for (const worker of Object.values(cluster.workers ?? {})) {
      const pid = worker?.process.pid;
      if (pid !== undefined && !worker?.isDead()) process.kill(pid, "SIGKILL");
    }
  });
  const reason = await new Promise<string>((resolve) => {
    stop = runPrimary({
      cluster,
      workers: 1,
      policy: createRestartPolicy({ maxRestarts: 2, windowMs: 60_000, backoffMs: 1 }),
      log: createLogger({ sink: (line) => void lines.push(JSON.parse(line) as Fields) }),
      onGiveUp: resolve,
    });
  });
  assert.equal(reason, "crash loop");
  assert.equal(forks.length, 3); // the first start and two restarts
  // Every exit the primary saw was the fixture's exit code 1.
  const codes = lines.filter((line) => "code" in line).map((line) => line["code"]);
  assert.deepEqual(codes, [1, 1, 1]);
});
