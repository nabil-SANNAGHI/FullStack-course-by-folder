// file: acme-orders/server/test/serve-prod.test.mts
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// serve-prod.mts runs as a child: its exit code, streams and processes are what an
// operator sees. A child is killed by pid in t.after() whatever happened.
const SERVE = fileURLToPath(new URL("../bin/serve-prod.mts", import.meta.url));
const TOKEN = "tok_fake1_abcdefghijklmnop";
const limit = { timeout: 30_000 };
type Line = Record<string, unknown>;

// PORT starts at 1 in the configuration, so a spawn test asks the system for a free one.
async function freePort(): Promise<number> {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address() as net.AddressInfo;
  probe.close();
  await once(probe, "close");
  return port;
}

// Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the child.
async function scratch(
  t: TestContext,
  extra: Record<string, string>,
): Promise<Record<string, string>> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "serve-prod-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const env = { PATH: process.env["PATH"] ?? "", API_TOKEN: TOKEN, DATA_DIR: dir };
  return { ...env, READINESS_GRACE_MS: "0", SHUTDOWN_TIMEOUT_MS: "5000", ...extra };
}

async function refused(t: TestContext, extra: Record<string, string>) {
  const env = await scratch(t, extra);
  const run = spawnSync(process.execPath, [SERVE], {
    env,
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  return { status: run.status, stderr: run.stderr.trim(), stdout: run.stdout };
}

async function launch(t: TestContext, extra: Record<string, string>) {
  const env = await scratch(t, { PORT: String(await freePort()), ...extra });
  const child = spawn(process.execPath, [SERVE], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = once(child, "close").then(([code]) => code as number | null);
  t.after(async () => {
    child.kill("SIGKILL"); // by pid; a no-op when the child already ended
    await closed;
  });
  const lines: Line[] = [];
  let rest = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop() ?? "";
    for (const part of parts) lines.push(JSON.parse(part) as Line);
  });
  const count = (msg: string): number => lines.filter((l) => l["msg"] === msg).length;
  const until = async (msg: string, n = 1): Promise<void> => {
    for (let i = 0; i < 2_000 && count(msg) < n; i++) await sleep(10);
    assert.ok(count(msg) >= n, `waited for ${n} x ${msg}`);
  };
  return { child, closed, lines, until, port: Number(env["PORT"]) };
}

const steps = (lines: Line[], role?: string): unknown[] =>
  lines
    .filter((l) => l["msg"] === "shutdown step" && l["role"] === role)
    .map((l) => l["step"]);

test("bad configuration exits 2 and names variables", limit, async (t) => {
  const single = await refused(t, { PORT: "not-a-port", API_TOKEN: "short-secret" });
  assert.equal(single.status, 2);
  assert.equal(single.stderr, "invalid configuration: PORT, API_TOKEN");
  assert.ok(!single.stderr.includes("short-secret"));
  assert.equal(single.stdout, ""); // nothing was started
  // The primary reads the shutdown settings itself: no worker is started for these.
  const grace = await refused(t, { WORKERS: "2", READINESS_GRACE_MS: "20000" });
  assert.equal(grace.status, 2);
  assert.equal(grace.stderr, "invalid configuration: READINESS_GRACE_MS");
  assert.equal(grace.stdout, "");
  const workers = await refused(t, { WORKERS: "0" });
  assert.equal(workers.status, 2);
  assert.equal(workers.stderr, "invalid configuration: WORKERS");
  // A worker refuses a bad PORT; the policy does not restart that (Section 4.9.8).
  const worker = await refused(t, { WORKERS: "2", PORT: "not-a-port" });
  assert.equal(worker.status, 2);
  assert.match(worker.stderr, /^invalid configuration: PORT/);
});

test("one process: SIGTERM ends with exit 0 and the steps in order", limit, async (t) => {
  const app = await launch(t, {});
  await app.until("listening");
  const ready = await fetch(`http://127.0.0.1:${app.port}/readyz`);
  assert.equal(ready.status, 200);
  app.child.kill("SIGTERM");
  assert.equal(await app.closed, 0);
  assert.deepEqual(steps(app.lines), ["not ready", "drain", "store"]);
  assert.equal(app.lines.at(-1)?.["step"], "store"); // flushed before the exit
  assert.ok(app.lines.every((l) => l["pid"] === app.child.pid)); // who wrote it
});

test("WORKERS=2: SIGTERM ends with exit 0 and no worker is left", limit, async (t) => {
  const snapshots = await mkdtemp(path.join(os.tmpdir(), "serve-prod-snap-"));
  t.after(() => rm(snapshots, { recursive: true, force: true }));
  // DIAG_ENABLED is set: a worker must not start the endpoint (all would bind its port).
  const app = await launch(t, {
    WORKERS: "2",
    DIAG_ENABLED: "true",
    DIAG_TOKEN: TOKEN,
    DIAG_PORT: String(await freePort()),
    SNAPSHOT_DIR: snapshots,
  });
  await app.until("listening", 2);
  const pids = app.lines
    .filter((l) => l["msg"] === "worker started")
    .map((l) => l["pid"] as number);
  assert.equal(pids.length, 2);
  app.child.kill("SIGTERM");
  assert.equal(await app.closed, 0);
  for (const pid of pids) assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  const stopped = app.lines.find((l) => l["msg"] === "workers stopped");
  assert.deepEqual(
    [stopped?.["exited"], stopped?.["failed"], stopped?.["killed"]],
    [2, 0, 0],
  );
  assert.deepEqual(steps(app.lines, "primary"), ["workers"]);
  const drained = app.lines.filter((l) => l["msg"] === "drained");
  assert.equal(drained.length, 2); // each worker drained its own server
  assert.equal(app.lines.filter((l) => l["msg"] === "diagnostics listening").length, 0);
});

test("a stuck request forces the worker: the primary exits 1", limit, async (t) => {
  const app = await launch(t, { WORKERS: "1", SHUTDOWN_TIMEOUT_MS: "500" });
  await app.until("listening");
  // An upload whose body is never finished: the drain cannot end by itself.
  const req = http.request({
    host: "127.0.0.1",
    port: app.port,
    method: "POST",
    path: "/orders",
    agent: false,
    headers: { "content-type": "application/json", "content-length": 100 },
  });
  req.on("error", () => undefined); // the cut connection is expected
  t.after(() => req.destroy());
  req.write("{");
  await sleep(100); // the worker has the request line and headers
  app.child.kill("SIGTERM");
  assert.equal(await app.closed, 1);
  const forced = app.lines.find((l) => l["msg"] === "shutdown forced");
  assert.equal(forced?.["step"], "drain"); // the worker's own deadline
  const stopped = app.lines.find((l) => l["msg"] === "workers stopped");
  assert.deepEqual([stopped?.["exited"], stopped?.["failed"]], [1, 1]);
});

test("a crash at start exits 1 and is logged", limit, async (t) => {
  const env = await scratch(t, {});
  const file = path.join(env["DATA_DIR"] ?? "", "a-file");
  await writeFile(file, "x");
  // A store folder below a file cannot be made: not a configuration error, a crash.
  const run = spawnSync(process.execPath, [SERVE], {
    env: { ...env, DATA_DIR: path.join(file, "orders"), PORT: String(await freePort()) },
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  assert.equal(run.status, 1);
  assert.ok(run.stdout.includes('"process failing"'));
  assert.ok(!run.stderr.includes("invalid configuration"));
});
