// file: examples/5.7/sqlite-hazards.mts
// Three traps of node:sqlite, run on purpose: the row's null prototype, an undefined
// that binds NULL, and a tenant filter joined into the SQL text (the mistake).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { makeOrder } from "./order-cut.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";

const db = new DatabaseSync(":memory:");
let current = "t-a";
const orders = createSqliteAdapter({ db, tenant: () => current });
await orders.put(makeOrder("PO-1"));
await orders.put(makeOrder("PO-2"));
current = "t-b";
await orders.put(makeOrder("PO-1"));

const row = db.prepare("SELECT seq, ref FROM orders WHERE ref = ?").get("PO-2");
console.log("row prototype is null:", Object.getPrototypeOf(row) === null);
try { assert.deepStrictEqual(row, { seq: 2, ref: "PO-2" }); }
catch (e) {
  console.log("deepStrictEqual(row, plain):", (e as Error).message.split("\n")[0]);
}
assert.deepStrictEqual({ ...row }, { seq: 2, ref: "PO-2" });
console.log("deepStrictEqual({ ...row }, plain): passes");

db.exec("CREATE TABLE loose (name TEXT) STRICT");
db.prepare("INSERT INTO loose (name) VALUES (?)").run(undefined as never);
const stored = db.prepare("SELECT * FROM loose").get();
console.log("undefined bound to a nullable column:", stored);
const missing = { ...makeOrder("PO-7"), currency: undefined as never };
const refused = await orders.put(missing).catch(
  (e: { errcode: number; message: string }) => `${e.errcode} ${e.message}`);
console.log("undefined bound to a NOT NULL column:", refused);

const hostile = "x' OR '1'='1";
const joined = db.prepare(`SELECT ref FROM orders WHERE tenant = '${hostile}'`).all();
const bound = db.prepare("SELECT ref FROM orders WHERE tenant = ?").all(hostile);
console.log("joined into the text:", joined.length, "rows");
console.log("bound:", bound.length, "rows");
db.close();
