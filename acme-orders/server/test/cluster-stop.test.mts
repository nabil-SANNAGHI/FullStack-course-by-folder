// file: acme-orders/server/test/cluster-stop.test.mts
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { runPrimary } from "../src/cluster/cluster-main.mts";
import type { ClusterLike, WorkerLike } from "../src/cluster/cluster-main.mts";
import { stopCluster } from "../src/cluster/cluster-stop.mts";
import type { StopCluster, StopWorker } from "../src/cluster/cluster-stop.mts";
import { createRestartPolicy } from "../src/cluster/restart-policy.mts";
import { createLogger, silentLogger } from "../src/log/logger.mts";
import type { Fields } from "../src/log/logger.mts";

const limit = { timeout: 30_000 };
const LONG = 60_000; // the deadline of a test that must not reach it

class FakeWorker implements WorkerLike, StopWorker {
  exitedAfterDisconnect = false;
  dead = false;
  readonly id: number;
  readonly process: { readonly pid: number };
  constructor(id: number) {
    this.id = id;
    this.process = { pid: 1_000 + id };
  }
  isDead(): boolean {
    return this.dead;
  }
}

// An emitter that forks nothing real: a test says when a worker exits.
class FakeCluster extends EventEmitter implements ClusterLike, StopCluster {
  readonly forked: FakeWorker[] = [];
  readonly workers: Record<number, FakeWorker> = {};
  fork(): FakeWorker {
    const worker = new FakeWorker(this.forked.length + 1);
    this.forked.push(worker);
    this.workers[worker.id] = worker;
    return worker;
  }
  exit(worker: FakeWorker, code: number | null): void {
    worker.dead = true;
    this.emit("exit", worker, code, null);
  }
}

const byPid = (cluster: FakeCluster, pid: number): FakeWorker =>
  cluster.forked.find((w) => w.process.pid === pid) as FakeWorker;

test("restarts stop before the first signal; no worker is replaced", limit, async () => {
  const cluster = new FakeCluster();
  const policy = createRestartPolicy({ maxRestarts: 5, windowMs: 1_000, backoffMs: 1 });
  const restarts: number[] = []; // a restart the primary would schedule
  const stop = runPrimary({
    cluster,
    workers: 2,
    policy,
    log: silentLogger,
    onGiveUp: () => assert.fail("no give-up expected"),
    delay: (ms) => {
      restarts.push(ms);
      return () => undefined;
    },
  });
  const events: string[] = [];
  const result = await stopCluster({
    cluster,
    stopRestarts: () => {
      events.push("stop");
      stop();
    },
    timeoutMs: LONG,
    log: silentLogger,
    kill: (pid, signal) => {
      events.push(`${signal} ${pid}`);
      cluster.exit(byPid(cluster, pid), 0); // exitedAfterDisconnect stays false
    },
  });
  assert.deepEqual(events, ["stop", "SIGTERM 1001", "SIGTERM 1002"]);
  assert.deepEqual(restarts, []); // an exit after SIGTERM scheduled no restart
  assert.equal(cluster.forked.length, 2);
  assert.deepEqual(result, { exited: 2, failed: 0, killed: 0 });
});

test("it resolves with the last exit and counts a failed worker", limit, async () => {
  const cluster = new FakeCluster();
  const [one, two] = [cluster.fork(), cluster.fork()];
  let settled = false;
  const pending = stopCluster({
    cluster,
    stopRestarts: () => undefined,
    timeoutMs: LONG,
    log: silentLogger,
    kill: () => undefined, // the workers exit when the test says so
  }).then((result) => {
    settled = true;
    return result;
  });
  cluster.exit(new FakeWorker(99), 0); // a worker nobody asked to stop: not counted
  cluster.exit(one, 0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(settled, false); // one worker is still running
  cluster.exit(two, 1);
  assert.deepEqual(await pending, { exited: 2, failed: 1, killed: 0 });
  assert.equal(cluster.listenerCount("exit"), 0); // the listener was removed
});

test("a worker that never exits is killed at the deadline", limit, async () => {
  const cluster = new FakeCluster();
  const [one, two] = [cluster.fork(), cluster.fork()];
  const sent: string[] = [];
  const lines: Fields[] = [];
  const sink = (line: string): void => void lines.push(JSON.parse(line) as Fields);
  const log = createLogger({ sink });
  const result = await stopCluster({
    cluster,
    stopRestarts: () => undefined,
    timeoutMs: 20,
    log,
    kill: (pid, signal) => {
      sent.push(`${signal} ${pid}`);
      if (signal === "SIGTERM" && pid === one.process.pid) cluster.exit(one, 0);
    },
  });
  assert.deepEqual(sent, ["SIGTERM 1001", "SIGTERM 1002", "SIGKILL 1002"]);
  assert.deepEqual(result, { exited: 1, failed: 0, killed: 1 });
  const warned = lines.find((l) => l["msg"] === "worker killed"); // the operator's clue
  assert.deepEqual([warned?.["worker"], warned?.["pid"]], [2, 1_002]);
  cluster.exit(two, null); // the kill lands late: nothing is counted twice
  assert.equal(cluster.listenerCount("exit"), 0);
});

test("a worker that exited earlier is not signalled", limit, async () => {
  const cluster = new FakeCluster();
  const [gone, alive] = [cluster.fork(), cluster.fork()];
  gone.dead = true;
  const sent: number[] = [];
  const result = await stopCluster({
    cluster,
    stopRestarts: () => undefined,
    timeoutMs: LONG,
    log: silentLogger,
    kill: (pid) => {
      sent.push(pid);
      cluster.exit(alive, 0);
    },
  });
  assert.deepEqual(sent, [alive.process.pid]);
  assert.deepEqual(result, { exited: 1, failed: 0, killed: 0 });
  // No workers at all: nothing to wait for, and the restarts were stopped anyway.
  let stopped = 0;
  const empty = await stopCluster({
    cluster: new FakeCluster(),
    stopRestarts: () => void (stopped += 1),
    timeoutMs: LONG,
    log: silentLogger,
  });
  assert.deepEqual(empty, { exited: 0, failed: 0, killed: 0 });
  assert.equal(stopped, 1);
});
