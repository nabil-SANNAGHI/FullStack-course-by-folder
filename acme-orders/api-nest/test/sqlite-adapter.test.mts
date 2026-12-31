// file: acme-orders/api-nest/test/sqlite-adapter.test.mts
// What only the SQL adapter has: the row mapping, the driver's errors kept inside, a
// tenant id that is bound and never joined into the SQL text, and a real rollback.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { AppError } from "acme-orders";
import { MapperError, toHead, toLineRows, toOrder } from "../src/data/order-rows.mts";
import { createSqliteAdapter } from "../src/data/sqlite-adapter.mts";
import { toDataError } from "../src/data/sqlite-errors.mts";
import { order } from "./helpers.mts";

const limit = { timeout: 30_000 };
const long = (n: number) => "R".repeat(n); // the table allows a ref of 1 to 64 characters

function open(tenant: () => string) {
  const db = new DatabaseSync(":memory:");
  return { db, repository: createSqliteAdapter({ db, tenant }) };
}

test("rows map to the domain object and back, in line order", limit, () => {
  const original = { ...order("PO-1"), lines: [
    { sku: "MUG", quantity: 2, unitPrice: "9.50" },
    { sku: "CUP", quantity: 1, unitPrice: "3" },
  ] };
  const head = Object.assign(Object.create(null), {
    ref: "PO-1", supplier_tenant: original.tenantId, currency: original.currency,
  }) as Record<string, unknown>;
  const stored = toLineRows(original).map((r) => Object.assign(Object.create(null), r));
  assert.deepEqual(toHead(original), ["PO-1", original.tenantId, original.currency]);
  assert.deepEqual(toOrder(head, [...stored].reverse()), original);
  assert.throws(() => toOrder(head, stored.slice(1)), MapperError);
});

test("a broken storage rule is INVALID_INPUT with fixed text; the driver's is the cause",
  limit, async () => {
    const { repository } = open(() => "t-a");
    const error = await repository.put(order(long(65))).catch((e: unknown) => e);
    assert.ok(error instanceof AppError);
    assert.deepEqual([error.code, error.message],
      ["INVALID_INPUT", "the order breaks a storage rule"]);
    assert.match(String((error.cause as Error).message), /CHECK constraint failed/);
    assert.doesNotMatch(error.message, /CHECK|orders|ref/);
  });

// What a call throws, or undefined when it does not throw.
const failure = (call: () => Promise<unknown>): Promise<unknown> =>
  call().then(() => undefined, (error: unknown) => error);

function assertSaveFailed(error: unknown): asserts error is AppError {
  assert.ok(error instanceof AppError);
  assert.deepEqual([error.code, error.message], ["SAVE_FAILED", ""]);
  assert.ok(error.cause instanceof Error); // the driver's error, for the log
}

test("any other driver failure is SAVE_FAILED on every call; the cause is kept", limit,
  async () => {
    const missing = open(() => "t-a");
    missing.db.exec("DROP TABLE order_lines"); // an error with a code, not a constraint
    const dropped = await failure(() => missing.repository.put(order("PO-1")));
    assertSaveFailed(dropped);
    assert.equal((dropped.cause as { errcode?: number }).errcode, 1);
    const { db, repository } = open(() => "t-a");
    const stream = repository.exportLines(); // prepared while the handle is open
    db.close();
    assertSaveFailed(await failure(() => repository.put(order("PO-1"))));
    assertSaveFailed(await failure(() => repository.get("PO-1")));
    assertSaveFailed(await failure(() => repository.list(0, 1)));
    assertSaveFailed(await failure(async () => {
      for await (const text of stream) assert.fail(text);
    }));
    assertSaveFailed(await failure(async () =>
      void createSqliteAdapter({ db, tenant: () => "t-a" })));
  });

test("an error that is already an AppError passes through unchanged", limit, () => {
  const known = new AppError("INVALID_INPUT", "already mapped");
  assert.equal(toDataError(known), known);
  const unknown = toDataError("not an Error");
  assert.deepEqual([unknown.code, unknown.cause], ["SAVE_FAILED", "not an Error"]);
});

test("a tenant id is bound, never joined into the SQL text", limit, async () => {
  let id = "t-a";
  const { repository } = open(() => id);
  await repository.put(order("PO-1"));
  id = "x' OR '1'='1";
  assert.equal(await repository.get("PO-1"), undefined);
  assert.deepEqual((await repository.list(0, 10)).items, []);
});

test("a rule that fails the second order rolls back the first", limit, async () => {
  const { db, repository } = open(() => "t-a");
  // the Zod schema accepts both; only the CHECK on the ref length refuses the second
  await assert.rejects(repository.putAll([order("A"), order(long(65))]),
    { code: "INVALID_INPUT" });
  assert.equal(await repository.get("A"), undefined);
  assert.equal(db.isTransaction, false);
});

test("when the engine already rolled back, the first error is the one reported", limit,
  async () => {
    const { db, repository } = open(() => "t-a");
    // RAISE(ROLLBACK) ends the transaction inside the engine: a later ROLLBACK fails
    db.exec(`CREATE TRIGGER stop BEFORE INSERT ON order_lines
      BEGIN SELECT RAISE(ROLLBACK, 'stop'); END;`);
    const error = await failure(() => repository.put(order("PO-1")));
    assert.ok(error instanceof AppError);
    assert.equal(error.code, "INVALID_INPUT");
    assert.equal((error.cause as Error).message, "stop");
    assert.equal(db.isTransaction, false);
  });
