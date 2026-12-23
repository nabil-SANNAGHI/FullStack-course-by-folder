// file: acme-orders/server/test/serve-diag.test.mts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// serve-diag.mts runs as a child process, so its exit code and streams are what an
// operator sees. The case ends before anything could listen: DIAG_TOKEN is too short. If
// a bug let the order server start, `timeout` ends the child.
const SERVE = fileURLToPath(new URL("../bin/serve-diag.mts", import.meta.url));
const limit = { timeout: 30_000 };

test("a short DIAG_TOKEN exits 2 and starts nothing", limit, async (t) => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "serve-diag-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  // Only PATH is inherited: the sandbox's NODE_OPTIONS must not reach the child. The
  // order server's own variables are valid, as a net: it would listen if it started.
  const env = {
    PATH: process.env["PATH"] ?? "",
    API_TOKEN: "tok_fake1_abcdefghijklmnop",
    DIAG_ENABLED: "true",
    DIAG_TOKEN: "short-secret",
  };
  const run = spawnSync(process.execPath, [SERVE], {
    cwd,
    env,
    encoding: "utf8",
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  assert.equal(run.status, 2);
  assert.equal(run.stderr.trim(), "invalid configuration: DIAG_TOKEN");
  assert.ok(!run.stderr.includes("short-secret"));
  assert.equal(run.stdout, ""); // no "listening" line: nothing was started
});
