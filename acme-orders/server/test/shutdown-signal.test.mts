// file: acme-orders/server/test/shutdown-signal.test.mts
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import http from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// graceful-fixture.mts runs as a child: a signal, an exit code and a log line are what
// an operator sees. The child is killed by pid in t.after() whatever happened, and the
// test asserts that its pid is gone. Port 0: the child says which port it got.
const FIXTURE = fileURLToPath(
  new URL("./fixtures/graceful-fixture.mts", import.meta.url),
);
const limit = { timeout: 30_000 };
const ORDER = JSON.stringify({
  ref: "PO-9",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

interface Child {
  readonly process: ChildProcess;
  readonly port: number;
  readonly lines: Record<string, unknown>[];
  readonly closed: Promise<number | null>; // the exit code
  until(what: string, test: () => boolean): Promise<void>;
}

async function launch(t: TestContext, env: Record<string, string>): Promise<Child> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "graceful-test-"));
  // Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the child.
  const child = spawn(process.execPath, [FIXTURE], {
    env: { PATH: process.env["PATH"] ?? "", DATA_DIR: dir, ...env },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const pid = child.pid;
  assert.ok(pid !== undefined);
  const closed = once(child, "close").then(([code]) => code as number | null);
  t.after(async () => {
    child.kill("SIGKILL"); // by pid; a no-op when the child already ended
    await closed;
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" }); // no child left
    await rm(dir, { recursive: true, force: true });
  });
  const lines: Record<string, unknown>[] = [];
  let rest = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    const parts = (rest + chunk).split("\n");
    rest = parts.pop() ?? "";
    for (const part of parts) lines.push(JSON.parse(part) as Record<string, unknown>);
  });
  const until = async (what: string, test: () => boolean): Promise<void> => {
    for (let i = 0; i < 2_000 && !test(); i++) await sleep(10);
    assert.ok(test(), `waited for: ${what}`);
  };
  await until("the port line", () => lines.length > 0);
  const port = lines[0]?.["port"];
  assert.equal(typeof port, "number");
  return { process: child, port: port as number, lines, closed, until };
}

const stepsDone = (c: Child): string[] =>
  c.lines.filter((l) => l["msg"] === "shutdown step").map((l) => String(l["step"]));

// An upload whose body is half sent: the request is in flight until `finish()`.
function halfUpload(t: TestContext, port: number) {
  const req = http.request({
    host: "127.0.0.1",
    port,
    method: "POST",
    path: "/orders",
    agent: false,
    headers: { "content-type": "application/json", "content-length": ORDER.length },
  });
  t.after(() => req.destroy());
  const answer = new Promise<string>((resolve) => {
    req.on("response", (res) => {
      res.resume();
      res.on("end", () => resolve(`${res.statusCode} ${res.headers["connection"]}`));
    });
    req.on("error", (e: NodeJS.ErrnoException) => resolve(`error ${e.code}`));
  });
  req.write(ORDER.slice(0, 20));
  return { answer, finish: () => req.end(ORDER.slice(20)) };
}

test("SIGTERM during an upload: 503 on /readyz, the 201, exit 0", limit, async (t) => {
  const child = await launch(t, {
    SHUTDOWN_TIMEOUT_MS: "20000",
    READINESS_GRACE_MS: "1500", // the window in which /readyz can still be asked
  });
  const upload = halfUpload(t, child.port);
  await sleep(50); // the server has the request line and headers
  const before = await fetch(`http://127.0.0.1:${child.port}/readyz`);
  assert.equal(before.status, 200); // ready, not merely "not draining"
  child.process.kill("SIGTERM");
  let status = 0;
  for (let i = 0; i < 100 && status !== 503; i++) {
    const res = await fetch(`http://127.0.0.1:${child.port}/readyz`, {
      signal: AbortSignal.timeout(5_000),
    });
    status = res.status;
    if (status !== 503) await sleep(20); // the signal had not arrived yet
  }
  assert.equal(status, 503);
  await child.until("the grace step", () => stepsDone(child).includes("not ready"));
  upload.finish(); // the drain is now waiting for exactly this request
  assert.equal(await upload.answer, "201 close");
  assert.equal(await child.closed, 0);
  assert.deepEqual(stepsDone(child), ["not ready", "drain", "store"]);
  const drained = child.lines.find((l) => l["msg"] === "drained");
  assert.deepEqual(drained?.["forced"], false);
});

test("a second SIGTERM with a request stuck exits 1 at once", limit, async (t) => {
  const child = await launch(t, {
    SHUTDOWN_TIMEOUT_MS: "60000", // only the second signal can end this in time
    READINESS_GRACE_MS: "0",
  });
  const upload = halfUpload(t, child.port); // never finished: a stuck request
  void upload.answer;
  await sleep(50);
  child.process.kill("SIGTERM");
  await child.until("the grace step", () => stepsDone(child).includes("not ready"));
  child.process.kill("SIGTERM");
  assert.equal(await child.closed, 1);
  const msgs = child.lines.map((l) => l["msg"]);
  assert.ok(msgs.includes("second signal: exit now"));
  assert.ok(!msgs.includes("shutdown forced")); // not the deadline: the signal did it
  assert.ok(!msgs.includes("drained"));
});

test("SIGINT behaves as SIGTERM", limit, async (t) => {
  const env = { SHUTDOWN_TIMEOUT_MS: "20000", READINESS_GRACE_MS: "0" };
  const child = await launch(t, env);
  child.process.kill("SIGINT");
  assert.equal(await child.closed, 0);
  const started = child.lines.find((l) => l["msg"] === "shutdown started");
  assert.equal(started?.["reason"], "SIGINT");
  assert.deepEqual(stepsDone(child), ["not ready", "drain", "store"]);
});
