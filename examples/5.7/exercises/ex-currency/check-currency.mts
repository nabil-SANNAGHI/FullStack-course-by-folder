// file: examples/5.7/exercises/ex-currency/check-currency.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-currency.
import { DatabaseSync } from "node:sqlite";
import type { AppError } from "../../../../acme-orders/src/index.mts";
import {
  createSqliteAdapter,
} from "../../../../acme-orders/api-nest/src/data/sqlite-adapter.mts";
import { SCHEMA as LIVE } from "../../../../acme-orders/api-nest/src/data/order-rows.mts";
import { order } from "../../../../acme-orders/api-nest/test/helpers.mts";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./currency.mts");
const { SCHEMA, insertHead } = await load<Exercise>(import.meta.dirname, "currency.mjs");

const fresh = (): DatabaseSync => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  return db;
};
// The adapters of acme-orders load the package by its name, this file by a path: two
// copies of AppError, so `instanceof` would lie. An AppError is told by its name.
const isAppError = (error: unknown): error is AppError =>
  error instanceof Error && error.name === "AppError";
const refusal = (currency: string): AppError | undefined => {
  const db = fresh();
  try {
    insertHead(db, currency);
    return undefined;
  } catch (error) {
    return isAppError(error) ? error : undefined;
  } finally {
    db.close();
  }
};
const stored = (currency: string): boolean => {
  const db = fresh();
  try {
    insertHead(db, currency);
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
};

await test("three capital letters are stored", async () =>
  ["EUR", "GBP", "USD"].every(stored));
await test("two, four or no letters are refused", async () =>
  ["EU", "EURO", ""].every((code) => refusal(code) !== undefined));
await test("a digit, a lowercase letter or a space in the code is refused", async () =>
  ["E1R", "eur", "EUr", " EUR", "EUR "].every((code) => refusal(code) !== undefined));
await test("a missing currency (NULL) is refused too", async () =>
  refusal(null as unknown as string) !== undefined);
await test("the refusal is INVALID_INPUT with fixed text, no engine text", async () => {
  const error = refusal("EURO");
  return error?.code === "INVALID_INPUT"
    && error.message === "the order breaks a storage rule";
});
await test("the driver's error is kept as the cause (CHECK, code 275)", async () => {
  const cause = refusal("EURO")?.cause as { errcode?: number } | undefined;
  return cause?.errcode === 275;
});
await test("a failure that is not a rule is not mapped to INVALID_INPUT", async () => {
  const db = fresh();
  db.exec("PRAGMA query_only = ON"); // the write fails, but not as a broken rule
  try {
    insertHead(db, "EUR");
    return false;
  } catch (error) {
    return isAppError(error) && error.code === "SAVE_FAILED" && error.message === "";
  }
});
// What a copied schema loses without a sound: the keys, the NOT NULLs, STRICT.
const shape = (schema: string): string => {
  const db = new DatabaseSync(":memory:");
  db.exec(schema);
  const rows = (sql: string) => JSON.stringify(db.prepare(sql).all());
  const out = [
    rows(`SELECT m.name AS t, c.name, c.type, c."notnull", c.pk
      FROM sqlite_schema m, pragma_table_info(m.name) c
      WHERE m.type = 'table' AND m.name IN ('orders', 'order_lines')
      ORDER BY m.name, c.cid`),
    rows(`SELECT m.name AS t, f."table", f."from", f."to"
      FROM sqlite_schema m, pragma_foreign_key_list(m.name) f
      WHERE m.type = 'table' ORDER BY m.name`),
    rows(`SELECT m.name AS t, i."unique", i.origin
      FROM sqlite_schema m, pragma_index_list(m.name) i
      WHERE m.type = 'table' ORDER BY m.name, i.origin`),
    rows("SELECT name, strict FROM pragma_table_list ORDER BY name"),
    rows("SELECT name FROM sqlite_schema ORDER BY name"),
  ];
  db.close();
  return out.join("\n");
};
await test("the rest of your schema is the adapter's: columns, keys, STRICT", async () =>
  shape(SCHEMA) === shape(LIVE));
await test("the ref rule holds at the table: 1 to 64 characters", async () => {
  const db = fresh();
  const put = db.prepare(`INSERT INTO orders (tenant, ref, supplier_tenant, currency)
    VALUES ('t-a', ?, 't1', 'EUR')`);
  const stores = (ref: string): boolean => {
    try {
      put.run(ref);
      return true;
    } catch {
      return false;
    }
  };
  return !stores("") && stores("R") && stores("S".repeat(64)) && !stores("T".repeat(65));
});
await test("the adapter still works on your tables; its other rule holds", async () => {
  const db = fresh();
  let current = "t-a";
  const repo = createSqliteAdapter({ db, tenant: () => current });
  await repo.put(order("PO-1"));
  const back = await repo.get("PO-1");
  let long: unknown;
  try {
    await repo.put(order("R".repeat(65)));
  } catch (error) {
    long = error;
  }
  current = "t-b";
  return back?.currency === "EUR" && (await repo.get("PO-1")) === undefined
    && isAppError(long) && long.code === "INVALID_INPUT"
    && long.message === "the order breaks a storage rule";
});
finish(
  "a bad currency stops at the table and arrives as INVALID_INPUT",
  "ex-currency: add the CHECK to SCHEMA and map the engine's error in insertHead",
);
