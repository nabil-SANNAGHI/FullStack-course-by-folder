// file: examples/5.7/quiz.mts
// The 5.7.15 quiz: one program, one line of output for each of the nine items. It
// uses only `:memory:` databases and the adapters of Chapter 5.7; no port, no file.
// Usage (repository root): node examples/5.7/quiz.mts
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createMemoryAdapter } from "./memory-adapter.mts";
import { makeOrder } from "./order-cut.mts";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";
import { CurrentUnit, TransactionManager } from "./unit-of-work.mts";
import { createUnitRepository } from "./unit-of-work.mts";

const lines: string[] = []; // filled out of order, printed in order
const say = (n: number, text: string): void => {
  lines[n] = `${n} ${text}`;
};
const count = (db: DatabaseSync, sql: string): number =>
  Number(db.prepare(sql).get()?.["n"]);

// 1 and 2: a bound undefined, and the row that comes back.
const raw = new DatabaseSync(":memory:");
raw.exec("CREATE TABLE loose (name TEXT) STRICT");
raw.prepare("INSERT INTO loose (name) VALUES (?)").run(undefined as never);
const row = raw.prepare("SELECT name FROM loose").get();
say(1, String(row?.["name"]));
try {
  assert.deepStrictEqual(row, { name: null });
  say(2, "passes");
} catch (error) {
  say(2, (error as Error).name);
}

// 3: the same name, two connections.
const one = new DatabaseSync(":memory:");
const two = new DatabaseSync(":memory:");
one.exec("CREATE TABLE t (x INTEGER)");
say(3, String(count(two, "SELECT count(*) AS n FROM sqlite_master")));

// 4, 6 and 7: the SQL adapter on its own database.
const db = new DatabaseSync(":memory:");
const sql = createSqliteAdapter({ db, tenant: () => "t-a" });
for (const ref of ["A", "B", "A", "C"]) await sql.put(makeOrder(ref));
const full = await sql.list(0, 3);
say(4, String(full.more));
say(6, full.items.map((e) => e.position).join(" "));
try {
  db.prepare("INSERT INTO orders (tenant, ref, supplier_tenant, currency)" +
    " VALUES ('t-a', 'A', 'x', 'EUR')").run();
} catch (error) {
  say(7, String(((error as { errcode: number }).errcode) & 0xff));
}

// 5: the contract's "same ref in two tenants" case, over a cache keyed by ref only.
function cached(inner: OrderRepository): OrderRepository {
  const seen = new Map<string, SupplierOrder | undefined>();
  return {
    ...inner,
    async get(ref) {
      if (!seen.has(ref)) seen.set(ref, await inner.get(ref));
      return seen.get(ref);
    },
    async put(order) { seen.delete(order.ref); return inner.put(order); },
  };
}
let current = "t-a";
const leaky = cached(createMemoryAdapter({ tenant: () => current }));
await leaky.put({ ...makeOrder("PO-1"), currency: "EUR" });
current = "t-b";
await leaky.put({ ...makeOrder("PO-1"), currency: "GBP" });
current = "t-a";
await leaky.get("PO-1");
current = "t-b";
say(5, String((await leaky.get("PO-1"))?.currency));

// 8 and 9: a unit over the SQL adapter.
const adapter = createSqliteAdapter({ db: two, tenant: () => "t-a" });
const unit = new CurrentUnit();
const orders = createUnitRepository(adapter, unit);
const manager = new TransactionManager(adapter, unit);
const log: string[] = [];
await manager.run(async () => {
  for (const ref of ["PO-1", "PO-2", ""]) await orders.put(makeOrder(ref));
  manager.afterCommit(() => log.push("orders placed"));
}).catch(() => undefined);
say(9, `${count(two, "SELECT count(*) AS n FROM orders")} stored, ${log.length} logged`);
let release: () => void = () => undefined;
const gate = new Promise<void>((resolve) => { release = resolve; });
let late: Promise<string> = Promise.resolve("");
await manager.run(async () => {
  late = gate.then(() => orders.put(makeOrder("PO-LATE")))
    .then(() => "stored", (error: Error) => error.name);
});
release();
say(8, await late);
for (const handle of [raw, one, two, db]) handle.close();
console.log(lines.filter(Boolean).join("\n"));
