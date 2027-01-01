// file: examples/5.7/sqlite-adapter-run.mts
// Runs the SQL adapter on a private in-memory database: put, update, list, export,
// two tenants, fail closed, and a batch whose third order breaks the CHECK.
import { DatabaseSync } from "node:sqlite";
import { makeOrder } from "./order-cut.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";

let current: string | undefined = "t-a";
const tenant = (): string => {
  if (current === undefined) throw new Error("no tenant resolved");
  return current;
};
const db = new DatabaseSync(":memory:");
const orders = createSqliteAdapter({ db, tenant });
const refs = async (): Promise<string> =>
  (await orders.list(0, 10)).items.map((e) => `${e.order.ref}@${e.position}`).join(" ");
const count = (): number =>
  Number(db.prepare("SELECT count(*) AS n FROM orders").get()?.["n"]);
const used = (): number => // the highest position number handed out so far
  Number(db.prepare("SELECT seq FROM sqlite_sequence WHERE name = ?")
    .get("orders")?.["seq"]);

try {
  await orders.put(makeOrder("PO-1"));
  await orders.put(makeOrder("PO-2"));
  await orders.put({ ...makeOrder("PO-1"), currency: "GBP" });
  console.log("get PO-1 currency:", (await orders.get("PO-1"))?.currency);
  console.log("get PO-404:", await orders.get("PO-404"));
  console.log("list:", await refs());
  console.log("numbers used:", used(), "for", count(), "orders");
  const one = await orders.list(0, 1);
  console.log("page of 1:", one.items.length, "more:", one.more);
  const two = await orders.list(0, 2);
  console.log("page of 2:", two.items.length, "more:", two.more);
  let lines = 0;
  for await (const chunk of orders.exportLines()) {
    lines += String(chunk).split("\n").length - 1;
  }
  console.log("export lines:", lines);

  current = "t-ab";
  await orders.put(makeOrder("PO-1"));
  console.log("t-ab list:", await refs());
  current = "t-a";
  console.log("t-a list:", await refs());

  current = undefined;
  console.log("no tenant:", await orders.get("PO-1").catch((e: Error) => e.message));
  current = "t-a";

  const before = count();
  const bad = makeOrder("P".repeat(65));
  const failure = await orders.putAll([makeOrder("PO-3"), makeOrder("PO-4"), bad])
    .catch((e: { code: string; errcode: number }) => `${e.code} ${e.errcode}`);
  console.log("batch with a 65-character ref:", failure, "| stored", count() - before);
  console.log("list after the batch:", await refs());
} finally {
  db.close();
}
