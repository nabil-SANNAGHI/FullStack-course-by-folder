// file: examples/5.7/clinic.mts
// The debugging clinic (Section 5.7.13): symptoms b to e of this chapter, each run
// broken beside its fix (symptom a is a compile error, saved by the probe script).
// One HTTP server on port 0; every database is `:memory:`.
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";
import { toDataError } from "./driver-errors.mts";
import { createMemoryAdapter } from "./memory-adapter.mts";
import { makeOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";
import { CurrentUnit, TransactionManager } from "./unit-of-work.mts";
import { createUnitRepository } from "./unit-of-work.mts";

const row = (label: string, text: string): void =>
  console.log(`${label.padEnd(36)}${text}`);

// b. a tenant filter joined into the SQL text, against the adapter's bound one.
const db = new DatabaseSync(":memory:");
let tenant = "t-a";
const sql = createSqliteAdapter({ db, tenant: () => tenant });
await sql.put(makeOrder("PO-1"));
tenant = "t-b";
await sql.put(makeOrder("PO-2"));
tenant = "x' OR '1'='1"; // what a hostile client sends as its tenant
const joined = db.prepare(`SELECT ref FROM orders WHERE tenant = '${tenant}'`).all();
row("b. filter joined into the text", `${joined.length} rows`);
row("b. the adapter's bound filter", `${(await sql.list(0, 10)).items.length} rows`);

// c. a transaction held across an await, against one synchronous unit each.
function interleave(held: boolean): Promise<string> {
  const o = new DatabaseSync(":memory:");
  o.exec("CREATE TABLE o (ref TEXT PRIMARY KEY) STRICT");
  const put = o.prepare("INSERT INTO o VALUES (?)");
  const request = async (ref: string, delay: number, fail: boolean): Promise<void> => {
    await sleep(delay);
    const own = fail || !held; // held: B writes with no BEGIN of its own (5.7.8)
    if (own) o.exec("BEGIN");
    put.run(ref);
    if (held && fail) await sleep(20); // the await inside A's transaction
    if (own) o.exec(fail ? "ROLLBACK" : "COMMIT");
  };
  return Promise.all([request("a1", 0, true), request("b1", 5, false)])
    .then(() => JSON.stringify(o.prepare("SELECT ref FROM o").all().map((r) => r["ref"])))
    .catch((e: Error) => e.message);
}
row("c. BEGIN held across an await", await interleave(true));
row("c. one synchronous unit each", await interleave(false));

// d and e. one server: a header before the commit, and a driver message in a body.
const memory = createMemoryAdapter({ tenant: () => "t-a" });
let failCommit = true;
const store: OrderRepository = {
  ...memory,
  putAll: async (orders) => {
    if (failCommit) throw new Error("store unavailable");
    return memory.putAll(orders);
  },
};
const current = new CurrentUnit();
const manager = new TransactionManager(store, current);
const orders = createUnitRepository(store, current);
let writeSet: string[] = [];
async function place(res: ServerResponse, early: boolean): Promise<void> {
  if (early) res.setHeader("Location", "/orders/PO-1"); // set before the commit
  try {
    await manager.run(async () => {
      await orders.put(makeOrder("PO-1"));
      writeSet = [...(current.get()?.writes.keys() ?? [])]; // d. print the write set
      manager.afterCommit(() => res.setHeader("Location", "/orders/PO-1"));
    });
    res.writeHead(201).end();
  } catch {
    res.writeHead(500).end();
  }
}
async function reject(res: ServerResponse, mapped: boolean): Promise<void> {
  try {
    await sql.put({ ...makeOrder("R".repeat(65)) });
  } catch (error) {
    const e = mapped ? toDataError(error) : (error as Error);
    res.writeHead(400).end(e.message);
  }
}
const server = createServer((req: IncomingMessage, res: ServerResponse) => {
  tenant = "t-a";
  const route = req.url ?? "";
  if (route.startsWith("/early")) void place(res, true);
  else if (route.startsWith("/late")) void place(res, false);
  else void reject(res, route === "/mapped");
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address() as AddressInfo;
const post = async (label: string, path: string, body: boolean): Promise<void> => {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { method: "POST" });
  const shown = body ? await res.text() : `Location: ${res.headers.get("location")}`;
  row(label, `${res.status} ${shown.slice(0, 44)}`);
};
try {
  await post("d. header set before the commit", "/early", false);
  row("d. the unit's write set", `[${writeSet.join(" ")}]`);
  await post("d. header in afterCommit", "/late", false);
  failCommit = false;
  await post("d. same, the commit succeeds", "/late", false);
  await post("e. driver message in the body", "/raw", true);
  await post("e. mapped", "/mapped", true);
} finally {
  server.close();
  db.close();
}
