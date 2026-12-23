// file: acme-orders/server/test/start-app.test.mts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { startApp } from "../src/app/start-app.mts";
import type { StartOptions } from "../src/app/start-app.mts";
import { ConfigError } from "../src/config.mts";
import type { Fields } from "../src/log/logger.mts";

const limit = { timeout: 30_000 };
const TOKEN = "tok_fake1_abcdefghijklmnop";
const STUCK = fileURLToPath(new URL("./fixtures/stuck-app.mts", import.meta.url));

// An app on port 0 with the logger's lines kept and exit replaced by a recorder.
async function start(
  t: TestContext,
  extra: Record<string, string> = {},
  options: StartOptions = {},
) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "start-app-test-"));
  const lines: Fields[] = [];
  const codes: number[] = [];
  const app = await startApp(
    { API_TOKEN: TOKEN, DATA_DIR: dir, READINESS_GRACE_MS: "0", ...extra },
    {
      port: 0,
      sink: (line) => void lines.push(JSON.parse(line) as Fields),
      exit: (code) => void codes.push(code),
      ...options,
    },
  );
  t.after(async () => {
    app.server.close(); // a test that failed before the drain must not leak a listener
    await rm(dir, { recursive: true, force: true });
  });
  return { app, lines, codes };
}

// Port and path to status and Connection header; a fresh socket each time.
function get(port: number, route: string, headers: http.OutgoingHttpHeaders = {}) {
  return new Promise<{ status: number | undefined; connection: string | undefined }>(
    (resolve, reject) => {
      http.get({ host: "127.0.0.1", port, path: route, agent: false, headers }, (res) => {
        res.resume();
        res.on("end", () =>
          resolve({ status: res.statusCode, connection: res.headers["connection"] }));
      }).on("error", reject);
    },
  );
}

const steps = (lines: Fields[]): unknown[] =>
  lines.filter((l) => l["msg"] === "shutdown step").map((l) => l["step"]);

test("ready after the start; draining: 503 and Connection: close", limit, async (t) => {
  const { app, codes } = await start(t, { READINESS_GRACE_MS: "2000" });
  const bound = app.server.address() as { address: string };
  assert.equal(bound.address, "127.0.0.1"); // loopback unless HOST says otherwise
  assert.equal((await get(app.port, "/readyz")).status, 200);
  assert.equal((await get(app.port, "/livez")).status, 200);
  const done = app.shutdown.run("test"); // the grace step now holds the server open
  const draining = await get(app.port, "/readyz");
  assert.equal(draining.status, 503);
  assert.equal(draining.connection, "close");
  assert.equal(await done, 0);
  assert.deepEqual(codes, [0]);
  await assert.rejects(get(app.port, "/livez"), { code: "ECONNREFUSED" });
});

test("readiness checks the data directory, liveness does not", limit, async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "start-app-dir-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { app } = await start(t, { DATA_DIR: dir });
  assert.equal((await get(app.port, "/readyz")).status, 200);
  await rm(dir, { recursive: true, force: true }); // the volume went away
  const res = await fetch(`http://127.0.0.1:${app.port}/readyz`);
  assert.equal(res.status, 503);
  const body = (await res.json()) as { reasons: string[] };
  assert.deepEqual(body.reasons, ["data directory"]); // the name an operator reads
  assert.equal((await get(app.port, "/livez")).status, 200);
});

test("the steps run in order, every line names its process", limit, async (t) => {
  const { app, lines, codes } = await start(t, { HOST: "0.0.0.0" });
  assert.equal((app.server.address() as { address: string }).address, "0.0.0.0");
  const order = { ref: "PO-1", tenantId: "t1", currency: "EUR", lines: [] };
  await app.store.put(order as never);
  assert.ok(lines.some((l) => l["msg"] === "order stored" && l["ref"] === "PO-1"));
  await app.shutdown.run("test");
  assert.deepEqual(steps(lines), ["not ready", "drain", "store"]);
  await assert.rejects(app.store.put(order as never), /closed/); // the store step ran
  const msgs = lines.map((l) => l["msg"]);
  assert.ok(msgs.indexOf("listening") < msgs.indexOf("shutdown started"));
  assert.ok(lines.every((l) => l["pid"] === process.pid));
  assert.equal(lines.at(-1)?.["step"], "store"); // flushed before exit was called
  assert.deepEqual(codes, [0]);
});

test("with DIAG_ENABLED the endpoint and the sampler stop first", limit, async (t) => {
  const off = await start(t);
  assert.equal(off.app.diagPort, undefined); // no endpoint unless enabled
  let cancelled = 0;
  let created = 0;
  let loopStopped = 0;
  const snapshots = await mkdtemp(path.join(os.tmpdir(), "start-app-snap-"));
  t.after(() => rm(snapshots, { recursive: true, force: true }));
  const { app, lines } = await start(
    t,
    { DIAG_ENABLED: "true", DIAG_TOKEN: TOKEN, DIAG_PORT: "0", SNAPSHOT_DIR: snapshots },
    {
      startLoop: () => ({
        report: () => ({
          windowMs: 1, utilization: 0, samples: 0,
          delayMeanMs: 0, delayP99Ms: 0, delayMaxMs: 0,
        }),
        stop: () => void (loopStopped += 1),
      }),
      setSampleTimer: () => {
        created += 1;
        return { unref: () => undefined, cancel: () => void (cancelled += 1) };
      },
    },
  );
  const diagPort = app.diagPort;
  assert.ok(diagPort !== undefined);
  const auth = { authorization: `Bearer ${TOKEN}` };
  assert.equal((await get(diagPort, "/debug/memory", auth)).status, 200);
  assert.equal(cancelled, 0);
  await app.shutdown.run("test");
  assert.deepEqual(steps(lines), ["not ready", "diagnostics", "drain", "store"]);
  const listening = lines.find((l) => l["msg"] === "diagnostics listening");
  assert.equal(listening?.["role"], "diag");
  assert.ok(!JSON.stringify(lines).includes(TOKEN)); // redacted in every line
  assert.equal(created, 1);
  assert.equal(cancelled, 1); // the sampler's timer was cancelled
  assert.equal(loopStopped, 1); // and the loop probe stopped
  await assert.rejects(get(diagPort, "/debug/memory", auth), { code: "ECONNREFUSED" });
  assert.equal(off.app.diagPort, undefined);
});

test("a bad configuration names every variable and starts nothing", limit, async () => {
  const lines: string[] = [];
  const env = {
    API_TOKEN: "short-secret",
    PORT: "not-a-port",
    READINESS_GRACE_MS: "20000", // not below the default SHUTDOWN_TIMEOUT_MS
    DIAG_ENABLED: "true", // needs DIAG_TOKEN and SNAPSHOT_DIR
    HOST: "localhost", // an address, not a name
  };
  await assert.rejects(startApp(env, { sink: (line) => void lines.push(line) }), (e) => {
    assert.ok(e instanceof ConfigError);
    assert.deepEqual(
      [...e.names].sort(),
      ["API_TOKEN", "DIAG_TOKEN", "HOST", "PORT", "READINESS_GRACE_MS", "SNAPSHOT_DIR"],
    );
    assert.ok(!e.message.includes("short-secret") && !e.message.includes("not-a-port"));
    return true;
  });
  assert.deepEqual(lines, []);
  // One bad variable alone still stops the start: here only HOST is wrong.
  await assert.rejects(startApp({ API_TOKEN: TOKEN, HOST: "localhost" }), (e) => {
    assert.ok(e instanceof ConfigError);
    assert.deepEqual(e.names, ["HOST"]);
    return true;
  });
});

test("a stuck last step cannot end the process with code 0", limit, async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "start-app-stuck-"));
  // Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the child.
  const child = spawn(process.execPath, [STUCK], {
    env: {
      PATH: process.env["PATH"] ?? "",
      API_TOKEN: TOKEN,
      DATA_DIR: dir,
      SHUTDOWN_TIMEOUT_MS: "400",
      READINESS_GRACE_MS: "0",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = once(child, "close").then(([code]) => code as number | null);
  t.after(async () => {
    child.kill("SIGKILL"); // by pid; a no-op when the child already ended
    await closed;
    await rm(dir, { recursive: true, force: true });
  });
  let output = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => void (output += chunk));
  for (let i = 0; i < 2_000 && !output.includes('"listening"'); i++) await sleep(10);
  assert.ok(output.includes('"listening"'), "waited for the listening line");
  child.kill("SIGTERM");
  assert.equal(await closed, 1); // the deadline forced it: exit was called
  assert.ok(output.includes('"shutdown forced"'));
  assert.ok(output.includes('"step":"stuck"'));
});
