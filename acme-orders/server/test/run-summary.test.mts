// file: acme-orders/server/test/run-summary.test.mts
import assert from "node:assert/strict";
import { execFileSync, fork } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { runSummary } from "../src/child/run-summary.mts";
import type { RunSummaryOptions } from "../src/child/run-summary.mts";
import { ToolError } from "../src/child/run-tool.mts";
import { LOG_NAME } from "../src/store/file-store.mts";

// A hung job fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };
const CHILD = new URL("../src/child/summary-process.mts", import.meta.url);

const row = (ref: string, tenantId: string): string =>
  JSON.stringify({
    ref,
    tenantId,
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  });

// A folder with the rows as the log (or with no log at all), removed after the test.
async function folder(t: TestContext, rows?: string[]): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "summary-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  if (rows === undefined) return dir;
  await writeFile(path.join(dir, LOG_NAME), rows.join("\n") + "\n");
  return dir;
}

// A log that is a named pipe nobody writes to: opening it blocks, so the child stays
// "mid-job" until something stops it. Linux and macOS only (it runs `mkfifo`).
async function stuck(t: TestContext): Promise<string> {
  const dir = await folder(t);
  execFileSync("mkfifo", [path.join(dir, LOG_NAME)]);
  return dir;
}

// Every child a test starts is killed by pid when the test ends, unless it has ended.
function tracker(t: TestContext) {
  const children: ChildProcess[] = [];
  t.after(() => {
    for (const child of children) {
      const done = child.exitCode !== null || child.signalCode !== null;
      if (!done && child.pid !== undefined) process.kill(child.pid, "SIGKILL");
    }
  });
  const track = (child: ChildProcess): void => void children.push(child);
  return { children, track };
}

async function failure(call: Promise<unknown>): Promise<ToolError> {
  try {
    await call;
  } catch (error) {
    assert.ok(error instanceof ToolError, `expected a ToolError, got ${String(error)}`);
    return error;
  }
  return assert.fail("expected runSummary to reject");
}

const roomy = { timeoutMs: 20_000 };

test("a Map of counts comes back; the last row per ref wins", limit, async (t) => {
  const dir = await folder(t, [
    row("A-1", "t1"), row("A-2", "t1"), row("A-3", "t1"),
    row("A-1", "t1"), row("A-3", "t2"), row("A-4", "t2"),
  ]);
  const { track } = tracker(t);
  const reply = await runSummary(dir, "req-7", { ...roomy, onSpawn: track });
  assert.ok(reply.counts instanceof Map);
  assert.deepEqual(reply.counts, new Map([["t1", 2], ["t2", 2]]));
});

test("the request id travels to the child and comes back", limit, async (t) => {
  const dir = await folder(t, [row("A-1", "t1")]);
  const { track } = tracker(t);
  const options: RunSummaryOptions = { ...roomy, onSpawn: track };
  assert.equal((await runSummary(dir, "req-7", options)).requestId, "req-7");
  assert.equal((await runSummary(dir, "req-8", options)).requestId, "req-8");
});

test("a missing log or a bad message gives no reply", limit, async (t) => {
  const { track } = tracker(t);
  const error = await failure(
    runSummary(await folder(t), "req-9", { ...roomy, onSpawn: track }),
  );
  assert.equal(error.reason, "exit");
  assert.equal(error.retryable, false);
  assert.equal((error.cause as { code?: unknown }).code, 1);
  // The same child, sent a message that would work if it were not checked.
  const dir = await folder(t, [row("A-1", "t1")]);
  const child = fork(CHILD, [], {
    serialization: "advanced",
    stdio: ["ignore", "ignore", "ignore", "ipc"],
    timeout: 20_000,
    killSignal: "SIGKILL",
  });
  track(child);
  const replies: unknown[] = [];
  child.on("message", (message) => replies.push(message));
  const closed = once(child, "close"); // created before the message is sent
  child.send({ dir, requestId: 7 });
  assert.deepEqual(await closed, [1, null]);
  assert.deepEqual(replies, []);
});

test("a child killed by SIGKILL is signal, killed or not", limit, async (t) => {
  for (const how of ["by pid", "by kill()"]) {
    const dir = await stuck(t);
    const { track } = tracker(t);
    const onSpawn = (child: ChildProcess): void => {
      track(child);
      // kill() sets child.killed, which says nothing about a deadline; a pid does not.
      if (how === "by kill()") child.kill("SIGKILL");
      else if (child.pid !== undefined) process.kill(child.pid, "SIGKILL");
    };
    const error = await failure(runSummary(dir, "req-10", { ...roomy, onSpawn }));
    assert.equal(error.reason, "signal", how);
    assert.equal(error.retryable, false, how);
    assert.equal((error.cause as { signal?: unknown }).signal, "SIGKILL", how);
  }
});

test("the timeout kills the child and is retryable", limit, async (t) => {
  const dir = await stuck(t);
  const { children, track } = tracker(t);
  const error = await failure(
    runSummary(dir, "req-11", { timeoutMs: 500, onSpawn: track }),
  );
  assert.equal(error.reason, "timeout");
  assert.equal(error.retryable, true);
  assert.equal(children[0]?.signalCode, "SIGKILL");
});

test("an abort kills the child", limit, async (t) => {
  const dir = await stuck(t);
  const { children, track } = tracker(t);
  const controller = new AbortController();
  const onSpawn = (child: ChildProcess): void => {
    track(child);
    controller.abort();
  };
  const error = await failure(
    runSummary(dir, "req-12", { timeoutMs: 5000, signal: controller.signal, onSpawn }),
  );
  assert.equal(error.reason, "aborted");
  assert.equal(error.retryable, false);
  assert.equal(children[0]?.signalCode, "SIGKILL");
});
