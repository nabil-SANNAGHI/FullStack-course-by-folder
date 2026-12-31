// file: acme-orders/api-nest/test/job-lock.test.mts
// The lock that elects one runner: the in-process one, and the SQLite lease that two
// connections to one file (two instances) share. A clock the test holds decides expiry.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { createMemoryLock, createSqliteLock } from "../src/jobs/job-lock.mts";

const limit = { timeout: 30_000 };

async function twoConnections(t: TestContext) {
  const dir = await mkdtemp(path.join(tmpdir(), "api-nest-lock-"));
  const file = path.join(dir, "locks.sqlite");
  const a = new DatabaseSync(file, { timeout: 2_000 });
  const b = new DatabaseSync(file, { timeout: 2_000 });
  t.after(async () => {
    a.close();
    b.close();
    await rm(dir, { recursive: true, force: true });
  });
  return { a, b };
}

test("memory: a second caller gets nothing until the lease is released", limit,
  async () => {
    const lock = createMemoryLock();
    const lease = await lock.acquire("nightly", 60_000);
    assert.ok(lease !== undefined);
    assert.equal(await lock.acquire("nightly", 60_000), undefined);
    await lease.release();
    await lease.release(); // a second release finds nothing to free and is harmless
    assert.ok(await lock.acquire("nightly", 60_000) !== undefined);
    assert.ok(await lock.acquire("weekly", 60_000) !== undefined); // another name
  });

test("memory: a lease expires at its exact millisecond; the old holder cannot release",
  limit, async () => {
    let clock = 0;
    const lock = createMemoryLock(() => clock);
    const old = await lock.acquire("nightly", 100);
    clock = 99;
    assert.equal(await lock.acquire("nightly", 100), undefined);
    clock = 100;
    const fresh = await lock.acquire("nightly", 100);
    assert.ok(old !== undefined && fresh !== undefined);
    await old.release(); // not the holder any more
    assert.equal(await lock.acquire("nightly", 100), undefined);
    await fresh.release();
    assert.ok(await lock.acquire("nightly", 100) !== undefined);
  });

test("sqlite: two connections to one file elect one holder", limit, async (t) => {
  const { a, b } = await twoConnections(t);
  const first = createSqliteLock(a);
  const second = createSqliteLock(b);
  const results = await Promise.all([first.acquire("nightly", 60_000),
    second.acquire("nightly", 60_000)]);
  assert.equal(results.filter((lease) => lease !== undefined).length, 1);
});

test("sqlite: a release lets the other instance in", limit, async (t) => {
  const { a, b } = await twoConnections(t);
  const first = createSqliteLock(a);
  const second = createSqliteLock(b);
  const lease = await first.acquire("nightly", 60_000);
  assert.equal(await second.acquire("nightly", 60_000), undefined);
  await lease?.release();
  assert.ok(await second.acquire("nightly", 60_000) !== undefined);
});

test("sqlite: a crashed holder's lease expires; its late release does not undo the new",
  limit, async (t) => {
    const { a, b } = await twoConnections(t);
    let clock = 1_000;
    const crashed = createSqliteLock(a, () => clock);
    const survivor = createSqliteLock(b, () => clock);
    const dead = await crashed.acquire("nightly", 100);
    clock = 1_099;
    assert.equal(await survivor.acquire("nightly", 100), undefined);
    clock = 1_100; // the exact expiry: the lease is free
    const taken = await survivor.acquire("nightly", 100);
    assert.ok(dead !== undefined && taken !== undefined);
    await dead.release(); // the old holder wakes up: it holds nothing now
    assert.equal(await createSqliteLock(a, () => clock).acquire("nightly", 100),
      undefined);
  });

test("sqlite: names are independent locks; releasing one frees only that name",
  limit, async (t) => {
    const { a, b } = await twoConnections(t);
    const first = createSqliteLock(a);
    const second = createSqliteLock(b);
    const nightly = await first.acquire("nightly", 60_000);
    assert.ok(await second.acquire("weekly", 60_000) !== undefined);
    await nightly?.release();
    assert.ok(await second.acquire("nightly", 60_000) !== undefined);
    assert.equal(await first.acquire("weekly", 60_000), undefined);
  });
