// file: examples/5.7/unit-of-work-run.mts
// Four units over the SQL adapter (`:memory:`): a bad third order stores nothing, a
// good batch stores three and logs once after the commit, a failure logs nothing, and
// a write that outlives its unit is refused. A gate, not a sleep, orders the late write.
import { DatabaseSync } from "node:sqlite";
import { makeOrder } from "./order-cut.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";
import { CurrentUnit, TransactionManager } from "./unit-of-work.mts";
import { createUnitRepository } from "./unit-of-work.mts";

const db = new DatabaseSync(":memory:");
const adapter = createSqliteAdapter({ db, tenant: () => "t-a" });
const current = new CurrentUnit();
const orders = createUnitRepository(adapter, current);
const manager = new TransactionManager(adapter, current);
const stored = (): number =>
  Number(db.prepare("SELECT count(*) AS n FROM orders").get()?.["n"]);

const log: string[] = [];
const place = (refs: string[]): Promise<void> => manager.run(async () => {
  for (const ref of refs) await orders.put(makeOrder(ref));
  console.log("  inside the unit, stored:", stored(), "read own write:",
    (await orders.get(refs[0]!))?.ref);
  manager.afterCommit(() =>
    log.push(`orders placed: ${refs.length}, stored ${stored()}`));
});

console.log("1. third order invalid (empty ref)");
await place(["PO-1", "PO-2", ""]).catch((e: Error) => console.log("  failed:", e.name));
console.log("  stored:", stored(), "log:", log.length);

console.log("2. three valid orders");
await place(["PO-1", "PO-2", "PO-3"]);
console.log("  stored:", stored(), "log:", log);

console.log("3. the handler fails after a put");
await manager.run(async () => {
  await orders.put(makeOrder("PO-9"));
  manager.afterCommit(() => log.push("must not run"));
  throw new Error("boom");
}).catch((e: Error) => console.log("  failed:", e.message));
console.log("  stored:", stored(), "log entries:", log.length);

console.log("4. a write after the unit ended");
let open: () => void = () => undefined;
const gate = new Promise<void>((resolve) => { open = resolve; });
let late: Promise<string> = Promise.resolve("");
await manager.run(async () => {
  late = gate.then(() => orders.put(makeOrder("PO-LATE")))
    .then(() => "stored", (e: Error) => e.name);
});
open();
console.log("  late write:", await late, "stored:", stored());
db.close();
