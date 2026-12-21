// file: acme-orders/server/test/file-store.test.mts
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { SupplierOrder } from "acme-orders";
import {
  LOG_NAME,
  StoreCorruptionError,
  openOrderStore,
} from "../src/store/file-store.mts";

// A hung store fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

const order = (ref: string, quantity = 1): SupplierOrder => ({
  ref,
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity, unitPrice: "9.50" }],
});
const row = (ref: string, quantity = 1): string => JSON.stringify(order(ref, quantity));

// Every test gets its own folder and removes it, even when an assertion fails.
type Body = (dir: string, log: string) => Promise<void>;

async function inFolder(body: Body): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "store-"));
  try {
    await body(dir, path.join(dir, LOG_NAME));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const logLines = async (log: string): Promise<string[]> =>
  (await readFile(log, "utf8")).split("\n").filter((line) => line !== "");

test("a reopened store sees what was put, the last row per ref", limit, async () => {
  await inFolder(async (dir) => {
    await using first = await openOrderStore(dir);
    await first.put(order("R1"));
    await first.put(order("R2"));
    await first.put(order("R1", 5));
    await first.close();
    await using second = await openOrderStore(dir);
    assert.equal(second.size, 2);
    assert.equal(second.logSize, 3);
    assert.equal(second.get("R1")?.lines[0]?.quantity, 5);
    assert.equal(second.repairedTail, false);
  });
});

test("200 puts and one compact give 200 whole distinct lines", limit, async () => {
  await inFolder(async (dir, log) => {
    const atRename: number[] = []; // log lines when each compact reaches its rename
    await using store = await openOrderStore(dir, {
      beforeRename: async () => {
        atRename.push((await logLines(log)).length);
      },
    });
    const refs = Array.from({ length: 200 }, (_, i) => `R${i}`);
    const work: Promise<void>[] = [];
    refs.forEach((ref, i) => {
      if (i === 100) work.push(store.compact()); // really between put 99 and put 100
      work.push(store.put(order(ref)));
    });
    await Promise.all(work);
    assert.deepEqual(atRename, [100]); // the compact waited for 100 puts, no more
    const lines = await logLines(log);
    assert.equal(lines.length, 200);
    const seen = lines.map((line) => (JSON.parse(line) as SupplierOrder).ref);
    assert.deepEqual(new Set(seen), new Set(refs)); // order is not asserted
    assert.equal(store.size, 200);
  });
});

test("compact keeps one line per ref; a later put reaches the file", limit, async () => {
  await inFolder(async (dir, log) => {
    await using store = await openOrderStore(dir);
    await store.put(order("R1"));
    await store.put(order("R1", 2));
    await store.put(order("R2"));
    assert.equal((await logLines(log)).length, 3);
    await store.compact();
    assert.equal(store.logSize, 2);
    assert.equal((await logLines(log)).length, 2);
    await store.put(order("R3")); // goes through the reopened handle
    assert.deepEqual(await logLines(log), [row("R1", 2), row("R2"), row("R3")]);
  });
});

test("a failed compact keeps the log and the store usable", limit, async () => {
  await inFolder(async (dir, log) => {
    const boom = new Error("boom");
    await using store = await openOrderStore(dir, {
      beforeRename: () => {
        throw boom;
      },
    });
    await store.put(order("R1"));
    await store.put(order("R1", 2));
    await assert.rejects(store.compact(), (error) => error === boom);
    assert.deepEqual(await readdir(dir), [LOG_NAME]);
    await store.put(order("R2"));
    assert.deepEqual(await logLines(log), [row("R1"), row("R1", 2), row("R2")]);
  });
});

test("a torn last line is dropped; the next put starts a line", limit, async () => {
  await inFolder(async (dir, log) => {
    await writeFile(log, `${row("R1")}\n${row("R2")}\n{"ref":"R3","ten`);
    await writeFile(path.join(dir, `.${LOG_NAME}.99-0.tmp`), "left by a crash");
    await using store = await openOrderStore(dir);
    assert.equal(store.repairedTail, true);
    assert.equal(store.size, 2);
    assert.deepEqual(await readdir(dir), [LOG_NAME]); // the stray temporary is gone
    await store.put(order("R4"));
    assert.deepEqual(await logLines(log), [row("R1"), row("R2"), row("R4")]);
  });
});

test("a valid last line with no newline is kept; the next put starts a line",
  limit, async () => {
  await inFolder(async (dir, log) => {
    await writeFile(log, `${row("R1")}\n${row("R2")}`);
    await using store = await openOrderStore(dir);
    assert.equal(store.size, 2);
    assert.equal(store.repairedTail, false);
    await store.put(order("R3"));
    assert.deepEqual(await logLines(log), [row("R1"), row("R2"), row("R3")]);
  });
});

test("a bad line anywhere else is damage and names its line", limit, async () => {
  await inFolder(async (dir, log) => {
    await writeFile(log, `${row("R1")}\nnot json\n${row("R3")}\n`);
    await assert.rejects(
      openOrderStore(dir),
      (error) => error instanceof StoreCorruptionError && error.line === 2,
    );
    await writeFile(log, `${row("R1")}\n{"ref":"R2"}\n`); // bad, last, newline present
    await assert.rejects(
      openOrderStore(dir),
      (error) => error instanceof StoreCorruptionError && error.line === 2,
    );
  });
});
