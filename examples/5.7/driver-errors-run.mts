// file: examples/5.7/driver-errors-run.mts
// Five driver errors against the mapping, then three HTTP requests (port 0): the raw
// message in a body, a mapped 400, and a mapped 500 whose cause is logged, not sent.
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  handleError, mapError,
} from "../../acme-orders/server/src/http/error-handler.mts";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";
import { toDataError, mapDriverErrors } from "./driver-errors.mts";
import { makeOrder } from "./order-cut.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";

const db = new DatabaseSync(":memory:");
const raw = createSqliteAdapter({ db, tenant: () => "t-a" });
db.prepare(`INSERT INTO orders (tenant, ref, supplier_tenant, currency)
  VALUES ('t-a', 'PO-1', 'acme', 'EUR')`).run();

const dir = mkdtempSync(path.join(os.tmpdir(), "driver-errors-"));
const one = new DatabaseSync(path.join(dir, "busy.db"));
const two = new DatabaseSync(path.join(dir, "busy.db"), { timeout: 0 });
one.exec("BEGIN IMMEDIATE");
const insert = (ref: string, currency: string | null) => db.prepare(
  `INSERT INTO orders (tenant, ref, supplier_tenant, currency)
   VALUES ('t-a', ?, 'x', ?)`).run(ref, currency);
const failures: [string, () => unknown][] = [
  ["duplicate key", () => insert("PO-1", "EUR")],
  ["CHECK, 65-char ref", () => insert("R".repeat(65), "EUR")],
  ["NOT NULL", () => insert("PO-9", null)],
  ["no such table", () => db.exec("SELECT * FROM nope")],
  ["database is locked", () => two.exec("BEGIN IMMEDIATE")],
];
for (const [label, run] of failures) {
  try { run(); } catch (e) {
    const err = e as Error & { errcode?: number };
    const mapped = mapError(toDataError(e));
    console.log(`${label.padEnd(20)} errcode ${String(err.errcode).padEnd(5)}` +
      ` -> ${mapped.code} ${mapped.status}`);
  }
}
one.exec("ROLLBACK");
one.close(); two.close();
rmSync(dir, { recursive: true, force: true });

const lines: string[] = [];
const log = createLogger({ sink: (l) => void lines.push(l), clock: () => new Date(0) });
const mapped = mapDriverErrors(raw);
const server = createServer((req, res: ServerResponse) => {
  const unmapped = req.url === "/unmapped";
  void (async () => {
    try { await (unmapped ? raw : mapped).put(makeOrder("R".repeat(65))); }
    catch (error) {
      if (unmapped) {
        res.writeHead(400).end(JSON.stringify({ error: (error as Error).message }));
      } else handleError(res, error, log);
    }
  })();
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address() as AddressInfo;
const call = async (url: string): Promise<void> => {
  const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: "POST" });
  console.log(`POST ${url} ${r.status}\n  ${await r.text()}`);
};
await call("/unmapped");
await call("/mapped");
db.close();
await call("/mapped");
server.close();
const last = JSON.parse(lines.at(-1) ?? "{}") as {
  msg: string; code: string; error: { cause?: { message: string } };
};
console.log(`log: ${last.msg}, ${last.code}, cause: ${last.error.cause?.message}`);
