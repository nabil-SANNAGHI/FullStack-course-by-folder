// file: acme-orders/server/test/request-context.test.mts
import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { readFile } from "node:fs";
import { Readable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import { test } from "node:test";
import { Worker } from "node:worker_threads";
import {
  MissingContextError,
  bindContext,
  getContext,
  requireContext,
  withContext,
} from "../src/context/request-context.mts";

// A hung wait fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

const ctx = (n: number) => ({ requestId: `req-${n}`, tenantId: "t1" });
const id = (): string | undefined => getContext()?.requestId;

test("outside withContext there is no context", limit, () => {
  assert.equal(getContext(), undefined);
  assert.throws(() => requireContext(), MissingContextError);
});

test("the context survives six kinds of wait and is gone after", limit, async () => {
  const seen: Array<string | undefined> = [];
  await withContext(ctx(1), async () => {
    seen.push(requireContext().requestId); // synchronous start
    await null;
    seen.push(id());
    await sleep(1);
    seen.push(id());
    await new Promise((done) => setImmediate(done));
    seen.push(id());
    await new Promise<void>((done) =>
      readFile(import.meta.filename, () => (seen.push(id()), done())),
    );
    const stream = Readable.from(["chunk"]);
    stream.on("data", () => seen.push(id()));
    await once(stream, "end");
  });
  assert.deepEqual(seen, Array<string>(6).fill("req-1"));
  assert.equal(getContext(), undefined); // run ended with the call
});

test("two interleaved requests never see each other's id", limit, async () => {
  async function handle(n: number): Promise<Array<string | undefined>> {
    const seen: Array<string | undefined> = [];
    for (let i = 0; i < 5; i++) {
      await sleep((n + i) % 3);
      seen.push(id());
    }
    return seen;
  }
  const [a, b] = await Promise.all([
    withContext(ctx(1), () => handle(1)),
    withContext(ctx(2), () => handle(2)),
  ]);
  assert.deepEqual(a, Array<string>(5).fill("req-1"));
  assert.deepEqual(b, Array<string>(5).fill("req-2"));
});

test("the stored context is a frozen copy", limit, () => {
  const input = { requestId: "req-1", tenantId: "t1" };
  withContext(input, () => {
    const stored = requireContext();
    assert.notEqual(stored, input);
    assert.deepEqual(stored, input);
    assert.ok(Object.isFrozen(stored));
    input.requestId = "changed"; // the caller's later edit is not seen
    assert.equal(id(), "req-1");
  });
});

test("a queued callback and a listener run in the caller's context", limit, () => {
  const jobs: Array<() => void> = [];
  const seen: Array<string | undefined> = [];
  const bus = new EventEmitter();
  withContext(ctx(4), () => {
    jobs.push(() => seen.push(id()));
    jobs.push(bindContext(() => seen.push(id())));
    bus.on("saved", () => seen.push(id()));
  });
  withContext(ctx(5), () => {
    for (const job of jobs) job();
    bus.emit("saved");
  });
  assert.deepEqual(seen, ["req-5", "req-4", "req-5"]);
});

test("a worker thread sees no context", limit, async () => {
  const url = new URL("./fixtures/context-worker.mts", import.meta.url);
  const worker = new Worker(url);
  try {
    const [reply] = await withContext(ctx(1), () => once(worker, "message"));
    assert.equal(reply, null);
  } finally {
    await worker.terminate();
  }
});
