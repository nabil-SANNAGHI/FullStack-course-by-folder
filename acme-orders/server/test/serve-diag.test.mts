// file: acme-orders/server/test/serve-diag.test.mts
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { readdirSync, statSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// serve-diag.mts runs as a child process, so its exit code, streams and ports are what
// an operator sees. A child that must not start is ended by the spawn timeout; one that
// does start is killed by pid in t.after(), before its folder is removed. Ports come from
// the operating system (a free one is asked for, then released), never from a fixed list.
const SERVE = fileURLToPath(new URL("../bin/serve-diag.mts", import.meta.url));
const limit = { timeout: 30_000 };
const TOKEN = "tok_fake1_abcdefghijklmnop";

// Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach a child. The order
// server's own variables are valid, as a net: it would listen if it started.
const baseEnv = (cwd: string): Record<string, string> => ({
  PATH: process.env["PATH"] ?? "",
  DATA_DIR: path.join(cwd, "orders"),
  API_TOKEN: "tok_fake1_orderapitoken_abcdefg",
});

// The port a listener on port 0 got, released again. Another process could take it
// before the child binds it; the test would then fail, never hang.
async function freePort(): Promise<number> {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address() as net.AddressInfo;
  probe.close();
  await once(probe, "close");
  return port;
}

async function scratch(t: TestContext): Promise<string> {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "serve-diag-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  return cwd;
}

// A child that has to exit at once, with the configuration `extra` on top of a valid one.
function refused(cwd: string, extra: Record<string, string>) {
  return spawnSync(process.execPath, [SERVE], {
    cwd,
    env: { ...baseEnv(cwd), ...extra },
    encoding: "utf8",
    timeout: 10_000,
    killSignal: "SIGKILL",
  });
}

test("a short DIAG_TOKEN exits 2 and starts nothing", limit, async (t) => {
  const cwd = await scratch(t);
  const snapshots = path.join(cwd, "snapshots");
  const run = refused(cwd, {
    DIAG_ENABLED: "true",
    DIAG_TOKEN: "short-secret",
    SNAPSHOT_DIR: snapshots,
  });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: DIAG_TOKEN");
  assert.ok(!run.stderr.includes("short-secret"));
  assert.equal(run.stdout, ""); // no "listening" line: nothing was started
});

test("enabled with no SNAPSHOT_DIR exits 2 and starts nothing", limit, async (t) => {
  const cwd = await scratch(t);
  const run = refused(cwd, { DIAG_ENABLED: "true", DIAG_TOKEN: TOKEN });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: SNAPSHOT_DIR");
  assert.equal(run.stdout, "");
});

// One serve-diag.mts child on a port of its own; `text()` is what it has written so far.
function launch(t: TestContext, cwd: string, extra: Record<string, string>) {
  const child = spawn(process.execPath, [SERVE], {
    cwd,
    env: { ...baseEnv(cwd), DIAG_TOKEN: TOKEN, ...extra },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  const add = (chunk: Buffer): void => void (output += chunk.toString("utf8"));
  child.stdout.on("data", add);
  child.stderr.on("data", add);
  t.after(async () => {
    child.kill("SIGKILL"); // by pid, our own child; the folder is removed by scratch()
    if (child.exitCode === null && child.signalCode === null) await once(child, "exit");
  });
  const until = async (needle: string): Promise<void> => {
    const deadline = Date.now() + 10_000;
    while (!output.includes(needle)) {
      if (Date.now() > deadline || child.exitCode !== null) {
        assert.fail(`no "${needle}" in the child's output: ${output}`);
      }
      await sleep(25);
    }
  };
  return { until, text: () => output };
}

const answerOf = (url: string, init?: RequestInit): Promise<Response | string> =>
  fetch(url, init).catch((error: Error & { cause?: { code?: string } }) =>
    String(error.cause?.code));

test("DIAG_ENABLED not set: the order port listens, the diagnostics port does not",
  limit, async (t) => {
    const cwd = await scratch(t);
    const [order, diag] = [await freePort(), await freePort()];
    // A valid token, a folder and a port are set, and still nothing may listen.
    const child = launch(t, cwd, {
      PORT: String(order),
      DIAG_PORT: String(diag),
      SNAPSHOT_DIR: path.join(cwd, "snapshots"), // every setting is valid
    });
    await child.until('"msg":"listening"');
    const health = await answerOf(`http://127.0.0.1:${order}/health`);
    assert.equal(typeof health === "string" ? health : health.status, 200);
    assert.equal(await answerOf(`http://127.0.0.1:${diag}/debug/memory`), "ECONNREFUSED");
    assert.ok(!child.text().includes("diagnostics listening"));
    assert.ok(!child.text().includes(TOKEN));
  });

test("DIAG_ENABLED true: the endpoint listens as configured, guarded, with limits",
  limit, async (t) => {
    const cwd = await scratch(t);
    const [order, diag] = [await freePort(), await freePort()];
    const snapshots = path.join(cwd, "private"); // not the child's default-looking name
    const child = launch(t, cwd, {
      PORT: String(order),
      DIAG_PORT: String(diag),
      DIAG_ENABLED: "true",
      SNAPSHOT_DIR: snapshots,
      SNAPSHOT_MAX_FILES: "2",
      SNAPSHOT_MIN_INTERVAL_MS: "1000",
    });
    await child.until("diagnostics listening");
    const lines = child.text().split("\n");
    const started = lines.find((l) => l.includes("diagnostics listening"));
    const line = JSON.parse(started ?? "{}") as {
      port: number;
      config: Record<string, unknown>;
    };
    assert.equal(line.port, diag); // the configured port, not another
    assert.equal(line.config["SNAPSHOT_DIR"], snapshots);
    assert.equal(line.config["DIAG_TOKEN"], "[redacted]");

    const call = (route: string, method: string, token: string | null) =>
      fetch(`http://127.0.0.1:${diag}${route}`, {
        method,
        headers: token === null ? {} : { authorization: `Bearer ${token}` },
      });
    assert.equal((await call("/debug/memory", "GET", null)).status, 401);
    assert.equal((await call("/debug/memory", "GET", TOKEN + "x")).status, 401);
    const memory = await call("/debug/memory", "GET", TOKEN);
    assert.equal(memory.status, 200);
    const body = (await memory.json()) as { latest: { heapUsed: number } | null };
    assert.ok((body.latest?.heapUsed ?? 0) > 0); // a real sampler, with a first sample
    // The snapshot guards, as wired: files in the configured folder, private; a request
    // inside the interval refused; the oldest removed beyond two files; the heap is far
    // below the default limit.
    const snap = async (): Promise<string> => {
      const res = await call("/debug/heapsnapshot", "POST", TOKEN);
      assert.equal(res.status, 201);
      return ((await res.json()) as { file: string }).file;
    };
    const first = await snap();
    assert.equal((await call("/debug/heapsnapshot", "POST", TOKEN)).status, 429);
    assert.deepEqual(readdirSync(snapshots), [first]);
    const mode = (p: string): string => (statSync(p).mode & 0o777).toString(8);
    const modes = [mode(snapshots), mode(path.join(snapshots, first))];
    assert.deepEqual(modes, ["700", "600"]); // folder and file are private
    await sleep(1_100); // past the interval
    const second = await snap();
    await sleep(1_100);
    const third = await snap();
    assert.deepEqual(readdirSync(snapshots).sort(), [second, third]); // the first is gone
    // The probes are the real ones: a loop report with samples, a slow sampler timer.
    const loop = (await (await call("/debug/loop", "GET", TOKEN)).json()) as {
      samples: number;
      windowMs: number;
    };
    assert.ok(loop.samples > 0 && loop.windowMs > 0, "a constant report");
    const after = (await (await call("/debug/memory", "GET", TOKEN)).json()) as {
      samples: number;
    };
    assert.ok(after.samples < 20, `${after.samples} samples: not on a 5 s timer`);
    // The order port carries no diagnostic route.
    const onOrder = await answerOf(`http://127.0.0.1:${order}/debug/memory`);
    assert.equal(typeof onOrder === "string" ? onOrder : onOrder.status, 404);
    assert.ok(!child.text().includes(TOKEN)); // never in the child's output
  });
