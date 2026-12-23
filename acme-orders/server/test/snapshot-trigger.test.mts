// file: acme-orders/server/test/snapshot-trigger.test.mts
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { createSnapshotTrigger } from "../src/diag/snapshot-trigger.mts";
import type { SnapshotTriggerOptions } from "../src/diag/snapshot-trigger.mts";

const MB = 1_048_576;
const modes = process.platform === "win32" ? { skip: "no POSIX modes" } : {};

// A folder that does not exist yet (the trigger makes it), removed when the test ends.
function folder(t: TestContext): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "snapshot-trigger-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return path.join(root, "snapshots");
}

// The clock, the heap size and the writer are the test's: no snapshot, no real time.
function fake(dir: string, extra: Partial<SnapshotTriggerOptions> = {}) {
  const state = { at: 95, heap: 10 * MB, writes: 0, fail: false };
  const trigger = createSnapshotTrigger({
    dir,
    maxFiles: 3,
    minIntervalMs: 1_000,
    maxHeapBytes: 512 * MB,
    now: () => state.at,
    heapUsed: () => state.heap,
    write: (file) => {
      if (state.fail) throw new Error("disk full");
      state.writes++;
      writeFileSync(file, "{}"); // the process's default mode, not the trigger's
    },
    ...extra,
  });
  return { state, trigger };
}

test("a second snapshot inside the interval is refused, then allowed", (t) => {
  const dir = folder(t);
  const { state, trigger } = fake(dir);
  assert.equal(trigger.trigger().ok, true);
  state.at += 999;
  assert.deepEqual(trigger.trigger(), { ok: false, reason: "too-soon" });
  assert.equal(state.writes, 1);
  state.at += 1;
  assert.equal(trigger.trigger().ok, true);
  assert.equal(state.writes, 2);
  assert.equal(readdirSync(dir).length, 2); // fewer than maxFiles: nothing is removed
});

test("a large heap is refused before anything is written", (t) => {
  const dir = folder(t);
  const { state, trigger } = fake(dir);
  state.heap = 512 * MB + 1;
  assert.deepEqual(trigger.trigger(), { ok: false, reason: "heap-too-large" });
  assert.equal(state.writes, 0);
  assert.throws(() => readdirSync(dir), { code: "ENOENT" }); // not even the folder
  state.heap = 512 * MB; // the limit itself is allowed; a refusal used no interval
  state.fail = true;
  assert.throws(() => trigger.trigger(), /disk full/);
  state.fail = false; // a failed write used no interval either
  assert.equal(trigger.trigger().ok, true);
});

test("only the newest files stay; names are fixed; modes are private", modes, (t) => {
  const dir = folder(t);
  mkdirSync(dir, { mode: 0o755 }); // a folder that exists: it is made private too
  const { state, trigger } = fake(dir, { maxFiles: 2, minIntervalMs: 0 });
  assert.equal(trigger.trigger().ok, true);
  for (const mine of ["notes.txt", "heap-5.heapsnapshot.bak"]) {
    writeFileSync(path.join(dir, mine), "mine"); // not snapshots: never removed
  }
  for (let i = 0; i < 3; i++) {
    state.at += 5;
    assert.equal(trigger.trigger().ok, true);
  }
  const names = readdirSync(dir).sort();
  // 95, 100, 105, 110: by number, not by text ("heap-95" sorts after "heap-100").
  const kept = ["heap-105.heapsnapshot", "heap-110.heapsnapshot"];
  assert.deepEqual(names, [...kept, "heap-5.heapsnapshot.bak", "notes.txt"].sort());
  assert.equal(statSync(dir).mode & 0o777, 0o700);
  assert.equal(statSync(path.join(dir, names[0] ?? "")).mode & 0o777, 0o600);
  assert.equal(trigger.trigger.length, 0); // no argument: nothing a caller could name
});

test("a real snapshot is a parseable file in a private folder", modes, (t) => {
  const dir = folder(t);
  const heap = { dir, maxFiles: 1, minIntervalMs: 0 };
  const refusing = createSnapshotTrigger({ ...heap, maxHeapBytes: 1 }); // real heap size
  assert.deepEqual(refusing.trigger(), { ok: false, reason: "heap-too-large" });
  const before = Date.now();
  const result = createSnapshotTrigger({ ...heap, maxHeapBytes: 4096 * MB }).trigger();
  assert.ok(result.ok);
  const name = /^heap-(\d+)\.heapsnapshot$/.exec(path.basename(result.file));
  assert.ok(Number(name?.[1]) >= before && Number(name?.[1]) <= Date.now());
  const parsed = JSON.parse(readFileSync(result.file, "utf8")) as { nodes: unknown[] };
  assert.ok(parsed.nodes.length > 0);
  assert.equal(statSync(result.file).mode & 0o777, 0o600);
  assert.equal(statSync(dir).mode & 0o777, 0o700);
});
