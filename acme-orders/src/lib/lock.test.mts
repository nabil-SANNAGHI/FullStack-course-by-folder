// file: acme-orders/src/lib/lock.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { KeyedLock } from "./lock.mts";

test("one holder per key; another key does not wait", async () => {
  const locks = new KeyedLock();
  const log: string[] = [];
  const first = await locks.acquire("sup-1");
  const second = locks.acquire("sup-1").then((lease) => {
    log.push("second sup-1 acquired");
    return lease;
  });
  const other = await locks.acquire("sup-2"); // sup-1 is held; sup-2 is free
  log.push("sup-2 acquired");
  log.push("first sup-1 released");
  await first[Symbol.asyncDispose]();
  const lease = await second;
  await first[Symbol.asyncDispose](); // a second release does nothing
  assert.equal(locks.isLocked("sup-1"), true); // still held by `lease`
  await lease[Symbol.asyncDispose]();
  await other[Symbol.asyncDispose]();
  assert.deepEqual(log, [
    "sup-2 acquired",
    "first sup-1 released",
    "second sup-1 acquired",
  ]);
  assert.equal(locks.isLocked("sup-1") || locks.isLocked("sup-2"), false);
});

test("await using releases the lock when the body throws", async () => {
  const locks = new KeyedLock();
  async function failingImport(): Promise<void> {
    await using _lease = await locks.acquire("sup-1"); // _: never read
    assert.equal(locks.isLocked("sup-1"), true);
    throw new Error("feed down");
  }
  await assert.rejects(failingImport(), { message: "feed down" });
  assert.equal(locks.isLocked("sup-1"), false);
});

test("an aborted waiter does not block the next one", async () => {
  const locks = new KeyedLock();
  const holder = await locks.acquire("sup-1");
  const controller = new AbortController();
  const gaveUp = locks.acquire("sup-1", controller.signal);
  const next = locks.acquire("sup-1");
  controller.abort();
  await assert.rejects(gaveUp, { name: "AbortError" });
  await holder[Symbol.asyncDispose]();
  const lease = await next; // would never settle if gaveUp kept its turn
  await lease[Symbol.asyncDispose]();
  assert.equal(locks.isLocked("sup-1"), false);
});
