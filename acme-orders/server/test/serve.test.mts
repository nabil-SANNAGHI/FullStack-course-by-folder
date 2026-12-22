// file: acme-orders/server/test/serve.test.mts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

// serve.mts is run as a child process, so its exit code and stderr are what an
// operator sees. Every case below ends before the server could listen; if a bug let
// one start, `timeout` ends the child, so nothing here waits forever or holds a port.
const SERVE = fileURLToPath(new URL("../bin/serve.mts", import.meta.url));
const TOKEN = "tok_fake1_abcdefghijklmnop";
const limit = { timeout: 60_000 };

async function serve(t: TestContext, args: string[], env: Record<string, string>) {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "serve-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  // Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the child.
  const run = spawnSync(process.execPath, [SERVE, ...args], {
    cwd,
    env: { PATH: process.env["PATH"] ?? "", ...env },
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  return { status: run.status, stderr: run.stderr, stdout: run.stdout };
}

test("a bad configuration exits 2 and names no value", limit, async (t) => {
  const run = await serve(t, [], { PORT: "not-a-port" });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: PORT, API_TOKEN");
  assert.ok(!run.stderr.includes("not-a-port"));
  assert.equal(run.stdout, "");
});

test("a flag beats the environment", limit, async (t) => {
  // PORT=4000 is valid; the flag is not. If the environment won, the server would start.
  const run = await serve(t, ["--port", "abc"], { PORT: "4000", API_TOKEN: TOKEN });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: PORT");
});

test("a missing or short API_TOKEN stops the start", limit, async (t) => {
  const missing = await serve(t, [], {});
  assert.equal(missing.status, 2);
  assert.equal(missing.stderr.trim(), "invalid configuration: API_TOKEN");
  const short = await serve(t, [], { API_TOKEN: "short-secret" });
  assert.equal(short.status, 2);
  assert.ok(!short.stderr.includes("short-secret"));
});
