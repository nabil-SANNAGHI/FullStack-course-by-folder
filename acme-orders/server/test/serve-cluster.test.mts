// file: acme-orders/server/test/serve-cluster.test.mts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

// serve-cluster.mts runs as a child process, so its exit code and streams are what an
// operator sees. Every case ends before a worker could listen: PORT is invalid in all
// of them. If a bug let the primary hang, `timeout` ends it and its workers lose their
// channel and exit.
const SERVE = fileURLToPath(new URL("../bin/serve-cluster.mts", import.meta.url));
const TOKEN = "tok_fake1_abcdefghijklmnop";
const limit = { timeout: 60_000 };

async function serve(t: TestContext, args: string[], env: Record<string, string>) {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "serve-cluster-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  // Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the children.
  const run = spawnSync(process.execPath, [SERVE, ...args], {
    cwd,
    env: { PATH: process.env["PATH"] ?? "", ...env },
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  return { status: run.status, stderr: run.stderr, stdout: run.stdout };
}

test("a worker with a bad configuration: the primary exits 2", limit, async (t) => {
  const run = await serve(t, [], { PORT: "not-a-port", API_TOKEN: TOKEN });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: PORT");
  assert.ok(!run.stderr.includes("not-a-port"));
  // The primary logged one start and one give-up: no restart line, so no loop.
  const lines = run.stdout.trim().split("\n");
  const msgs = lines.map((line) => (JSON.parse(line) as { msg: string }).msg);
  assert.deepEqual(msgs, ["worker started", "giving up"]);
});

test("a bad WORKERS is rejected before any worker starts", limit, async (t) => {
  // PORT is bad too, as a net: a primary that wrongly accepted WORKERS would start
  // workers that stop on PORT (stderr would differ), never ones that listen.
  const base = { PORT: "not-a-port", API_TOKEN: TOKEN };
  for (const bad of ["abc", "0", "-1", "1.5", ""]) {
    const run = await serve(t, [], { ...base, WORKERS: bad });
    assert.equal(run.status, 2, `WORKERS=${bad}`);
    assert.equal(run.stderr.trim(), "invalid configuration: WORKERS");
    assert.equal(run.stdout, ""); // no worker was started
  }
  // The flag beats the environment, as --port does in serve.mts.
  const flag = await serve(t, ["--workers", "x"], { ...base, WORKERS: "2" });
  assert.equal(flag.status, 2);
  assert.equal(flag.stderr.trim(), "invalid configuration: WORKERS");
});
