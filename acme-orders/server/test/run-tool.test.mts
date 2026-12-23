// file: acme-orders/server/test/run-tool.test.mts
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { AppError } from "acme-orders";
import { runTool, TOOL_FAILURES, ToolError } from "../src/child/run-tool.mts";
import type { ToolFailure } from "../src/child/run-tool.mts";

// A hung child fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };
const node = process.execPath;
const roomy = { timeoutMs: 20_000, maxBuffer: 1024 };

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0); // signal 0 only tests that the process exists
    return true;
  } catch {
    return false;
  }
}

// A child that writes its pid to a file and then waits forever (and, if asked, ignores
// the signals a plain kill() or Ctrl-C sends). t.after() kills it by that pid, so a
// failing test leaves nothing running; a test that saw it die deletes the file first,
// so a reused pid is never signalled.
async function hanging(t: TestContext, stubborn = false) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "run-tool-"));
  const pidFile = path.join(dir, "pid");
  const ignore = "for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP'])" +
    " process.on(s, () => {});";
  const script =
    (stubborn ? ignore : "") +
    "require('node:fs').writeFileSync(process.argv[1], String(process.pid));" +
    "setInterval(() => {}, 1000)";
  const read = (): Promise<string> => readFile(pidFile, "utf8").catch(() => "");
  t.after(async () => {
    const text = await read();
    if (text !== "") {
      try {
        process.kill(Number(text), "SIGKILL");
      } catch {
        // already gone
      }
    }
    await rm(dir, { recursive: true, force: true });
  });
  return {
    args: ["-e", script, pidFile],
    async started(): Promise<void> {
      while ((await read()) === "") await sleep(20); // the 30 s limit ends a hang
    },
    // An abort rejects while the child is still dying, so wait for it (the 30 s limit
    // ends a child that never dies). An empty file: it was stopped before it wrote.
    async assertGone(): Promise<void> {
      const text = await read();
      if (text === "") return;
      while (alive(Number(text))) await sleep(20);
      await rm(pidFile);
    },
  };
}

async function failure(call: Promise<unknown>): Promise<ToolError> {
  try {
    await call;
  } catch (error) {
    assert.ok(error instanceof ToolError, `expected a ToolError, got ${String(error)}`);
    return error;
  }
  return assert.fail("expected runTool to reject");
}

test("each failure kind has its own message, and no argument is in it", () => {
  const said: Record<ToolFailure, string> = {
    timeout: "tool did not finish in time",
    aborted: "tool was cancelled",
    "output-too-large": "tool printed more than the byte limit",
    "not-found": "tool was not found",
    exit: "tool exited with an error",
    signal: "tool was killed by a signal",
  };
  assert.deepEqual(Object.keys(said).sort(), [...TOOL_FAILURES].sort());
  for (const reason of TOOL_FAILURES) {
    assert.equal(new ToolError(reason, "tool", undefined).message, said[reason]);
  }
});

test("stdout and stderr come back as text", limit, async () => {
  const script = "console.log('out'); console.error('err')";
  const result = await runTool(node, ["-e", script], roomy);
  assert.deepEqual(result, { stdout: "out\n", stderr: "err\n" });
});

test("no shell: an argument with a semicolon stays one line", limit, async () => {
  const result = await runTool(node, ["-p", "process.argv[1]", "a; echo X"], roomy);
  assert.equal(result.stdout, "a; echo X\n");
});

test("a timeout kills a child that ignores SIGTERM", limit, async (t) => {
  const child = await hanging(t, true);
  const error = await failure(runTool(node, child.args, { ...roomy, timeoutMs: 1000 }));
  assert.equal(error.reason, "timeout");
  assert.equal(error.retryable, true);
  assert.equal(error.code, "SUPPLIER_UNAVAILABLE");
  assert.equal(error.name, "ToolError");
  assert.ok(error instanceof AppError);
  assert.ok(error.message.endsWith(" did not finish in time"));
  await child.assertGone();
});

test("the byte limit allows exactly maxBuffer and not one more", limit, async () => {
  const out = (n: number): string[] => ["-e", `process.stdout.write("x".repeat(${n}))`];
  const ok = await runTool(node, out(10), { ...roomy, maxBuffer: 10 });
  assert.equal(ok.stdout.length, 10);
  const error = await failure(runTool(node, out(11), { ...roomy, maxBuffer: 10 }));
  assert.equal(error.reason, "output-too-large");
  assert.equal(error.retryable, false);
});

test("an abort stops even a child that ignores SIGTERM", limit, async (t) => {
  const child = await hanging(t, true);
  const controller = new AbortController();
  const call = runTool(node, child.args, { ...roomy, signal: controller.signal });
  await child.started(); // abort a program that is running, not one still starting
  controller.abort();
  const error = await failure(call);
  assert.equal(error.reason, "aborted");
  assert.equal(error.retryable, false);
  await child.assertGone();
});

test("a finished run leaves no listener on the caller's signal", limit, async () => {
  const { signal } = new AbortController(); // a long-lived signal, never aborted
  const listeners = (): number => getEventListeners(signal, "abort").length;
  await runTool(node, ["-e", "1"], { ...roomy, signal });
  assert.equal(listeners(), 0);
  await failure(runTool(node, ["-e", "process.exit(1)"], { ...roomy, signal }));
  assert.equal(listeners(), 0); // also after a failure
});

test("a missing program is not-found; other start failures pass", limit, async () => {
  const error = await failure(runTool("no-such-binary-xyz-4911", [], roomy));
  assert.equal(error.reason, "not-found");
  assert.equal(error.retryable, false);
  assert.ok(error.message.startsWith("no-such-binary-xyz-4911 "));
  // A directory cannot be run (EACCES): not a failure the mapping knows, so it
  // is a bug to fix and is rethrown untouched, not turned into a ToolError.
  await assert.rejects(runTool(os.tmpdir(), [], roomy), { code: "EACCES" });
});

test("a non-zero exit is exit, with the code in the cause", limit, async () => {
  // The last argument stands for a secret: it must not reach the message (Section 4.8.7).
  const args = ["-e", "process.exit(4)", "s3cret-argument"];
  const error = await failure(runTool(node, args, roomy));
  assert.equal(error.reason, "exit");
  assert.equal(error.retryable, false);
  assert.equal(error.message, `${node} exited with an error`);
  assert.ok(!error.message.includes("s3cret-argument"));
  assert.equal((error.cause as { code?: unknown }).code, 4);
});

test("a child killed by a signal is signal, not exit", limit, async () => {
  const script = "process.kill(process.pid, 'SIGKILL')";
  const error = await failure(runTool(node, ["-e", script], roomy));
  assert.equal(error.reason, "signal");
  assert.equal(error.retryable, false);
  assert.equal((error.cause as { signal?: unknown }).signal, "SIGKILL");
});
