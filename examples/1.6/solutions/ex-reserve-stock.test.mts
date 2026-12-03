// file: examples/1.6/solutions/ex-reserve-stock.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Inventory } from "./ex-reserve-stock.mts";
import type { Audit } from "./ex-reserve-stock.mts";

// An audit that logs when each write starts and ends, with an await in between, so
// overlapping reservations would show up as interleaved lines (no timers needed).
function auditInto(log: string[]): Audit {
  return async (line) => {
    log.push(`start ${line}`);
    await null;
    log.push(`end ${line}`);
  };
}

test("parallel calls for one SKU run one after another, in call order", async () => {
  const log: string[] = [];
  const inventory = new Inventory([["MUG", 5]], auditInto(log));
  await Promise.all([
    inventory.reserve("MUG", 1, "Ann"),
    inventory.reserve("MUG", 2, "Ben"),
  ]);
  assert.equal(inventory.stockOf("MUG"), 2);
  assert.deepEqual(log, [
    "start Ann reserves 1 MUG", "end Ann reserves 1 MUG",
    "start Ben reserves 2 MUG", "end Ben reserves 2 MUG",
  ]);
});

test("sold out: the second buyer fails, the chain goes on", async () => {
  const inventory = new Inventory([["MUG", 1]], auditInto([]));
  const results = await Promise.allSettled([
    inventory.reserve("MUG", 1, "Ann"),
    inventory.reserve("MUG", 1, "Ben"),
    inventory.reserve("MUG", 0, "Cy"),
  ]);
  assert.deepEqual(
    results.map((result) => result.status),
    ["fulfilled", "rejected", "fulfilled"],
  );
  assert.equal(inventory.stockOf("MUG"), 0);
});

test("different SKUs do not wait for each other", async () => {
  const log: string[] = [];
  const inventory = new Inventory([["MUG", 5], ["PEN", 5]], auditInto(log));
  await Promise.all([
    inventory.reserve("MUG", 1, "Ann"),
    inventory.reserve("PEN", 1, "Ben"),
  ]);
  assert.deepEqual(log, [
    "start Ann reserves 1 MUG", "start Ben reserves 1 PEN",
    "end Ann reserves 1 MUG", "end Ben reserves 1 PEN",
  ]);
});
