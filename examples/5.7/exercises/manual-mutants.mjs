// file: examples/5.7/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.7.14): semantic changes
// the generator of ../mutate.mjs does not invent (a position counter, a SQL text, a
// decorator, a route, an argument, a restored check). Each has a class and one or more
// exact text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.7/solutions";
const DEL = `${S}/ex-delete/delete.mts`;
const LAT = `${S}/ex-latency/latency.mts`;
const CUR = `${S}/ex-currency/currency.mts`;
const TEN = `${S}/ex-tenant-test/tenant-test.mts`;
const REC = `${S}/ex-after-commit/receive.mts`;
const BRK = `${S}/ex-break/break.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(DEL, "position", ["orders.set(order.ref, { position: ++next, order });", "orders.set(order.ref, { position: orders.size + 1, order });"]),
  m(DEL, "position", ["let next = 0;", "let next = 1;"]),
  m(DEL, "position", ["position: ++next,", "position: next++,"]),
  m(DEL, "position", ["position: ++next,", "position: 1,"]),
  m(DEL, "result", ["delete: async (ref) => mine().delete(ref),", "delete: async (ref) => (mine().delete(ref), true),"]),
  m(DEL, "result", ["delete: async (ref) => mine().delete(ref),", "delete: async (ref) => (mine().delete(ref), false),"]),
  m(DEL, "tenant", ["delete: async (ref) => mine().delete(ref),", "delete: async (ref) => [...byTenant.values()].some((o) => o.delete(ref)),"]),
  m(DEL, "sql", ["      dropLines.run(seq);\n", ""]),
  m(DEL, "sql", ["      dropOrder.run(seq);\n", ""]),
  m(DEL, "sql", ["WHERE tenant = ? AND ref = ?\");", "WHERE ref = ?\");"], ["found.get(id, ref)", "found.get(ref)"]),
  m(DEL, "sql", ["WHERE tenant = ? AND ref = ?\");", "WHERE tenant LIKE ? || '%' AND ref = ?\");"]),
  m(DEL, "sql", ["DELETE FROM order_lines WHERE order_seq = ?", "DELETE FROM order_lines WHERE line_no = ?"]),
  m(DEL, "sql", ["DELETE FROM orders WHERE seq = ?", "DELETE FROM orders WHERE ref = ?"]),
  m(DEL, "unit", ["      db.exec(\"BEGIN\");\n", ""], ["        db.exec(\"COMMIT\");\n", ""]),
  m(DEL, "unit", ["        if (db.isTransaction) db.exec(\"ROLLBACK\");\n", ""]),
  m(DEL, "unit", ["        if (db.isTransaction) db.exec(\"ROLLBACK\");\n        throw error;", "        throw error;"]),
  m(DEL, "unit", ["      db.exec(\"BEGIN\");\n", "      db.exec(\"BEGIN IMMEDIATE\");\n"]),
  m(DEL, "unit", ["        db.exec(\"COMMIT\");", "        db.exec(\"ROLLBACK\");"]),
  m(DEL, "tenant", ["      const id = tenant();\n      const head = found.get(id, ref);", "      const head = found.get(\"t-a\", ref);"]),
  m(DEL, "reuse", ["  const adapter = createSqliteAdapter(options); // creates the tables first\n", ""], ["    ...adapter,", "    ...createSqliteAdapter(options),"]),
  m(LAT, "wait", ["    await sleep(ms);\n    return call();", "    return call();"]),
  m(LAT, "wait", ["    await sleep(ms);\n    return call();", "    await sleep(1);\n    return call();"]),
  m(LAT, "wait", ["        await sleep(ms);\n        yield* source;", "        yield* source;"]),
  m(LAT, "wait", ["        await sleep(ms);\n        yield* source;", "        await sleep(1);\n        yield* source;"]),
  m(LAT, "once", ["    await sleep(ms);\n    return call();", "    await sleep(ms);\n    await call();\n    return call();"]),
  m(LAT, "forward", ["put: (order) => slow(() => inner.put(order)),", "put: (order) => slow(() => inner.putAll([order])),"]),
  m(LAT, "forward", ["putAll: (orders) => slow(() => inner.putAll(orders)),", "putAll: (orders) => slow(async () => { for (const o of orders) await inner.put(o); }),"]),
  m(LAT, "forward", ["slow(() => inner.list(afterPosition, limit))", "slow(() => inner.list(limit, afterPosition))"]),
  m(LAT, "forward", ["slow(() => inner.get(ref))", "slow(() => inner.get(ref.toUpperCase()))"]),
  m(LAT, "forward", ["slow(() => inner.list(afterPosition, limit))", "slow(() => inner.list(afterPosition, limit + 1))"]),
  m(LAT, "lazy", ["      const source = inner.exportLines(); // read now: the tenant is known now\n", ""], ["        yield* source;", "        yield* inner.exportLines();"]),
  m(LAT, "stream", ["      return Readable.from(async function* () {\n        await sleep(ms);\n        yield* source;\n      }());", "      return source;"]),
  m(LAT, "stream", ["        yield* source;", "        for await (const chunk of source) yield chunk;"]),
  m(LAT, "stream", ["        yield* source;", "        yield* [...(await Array.fromAsync(source))].slice(0, 1);"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (currency GLOB '[A-Z][A-Z]')"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (currency GLOB '[A-Z][A-Z][A-Z]*')"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (currency GLOB '[A-Za-z][A-Za-z][A-Za-z]')"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (length(currency) = 3)"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (length(currency) >= 3)"]),
  m(CUR, "check", ["CHECK (currency GLOB '[A-Z][A-Z][A-Z]')", "CHECK (currency <> '')"]),
  m(CUR, "check", ["    currency TEXT NOT NULL CHECK (currency GLOB '[A-Z][A-Z][A-Z]'),", "    currency TEXT NOT NULL,"]),
  m(CUR, "check", ["    currency TEXT NOT NULL CHECK (currency GLOB '[A-Z][A-Z][A-Z]'),", "    currency TEXT CHECK (currency GLOB '[A-Z][A-Z][A-Z]'),"]),
  m(CUR, "schema", ["CHECK (length(ref) BETWEEN 1 AND 64)", "CHECK (length(ref) BETWEEN 1 AND 65)"]),
  m(CUR, "schema", ["CHECK (length(ref) BETWEEN 1 AND 64)", "CHECK (length(ref) BETWEEN 0 AND 64)"]),
  m(CUR, "schema", ["    ref TEXT NOT NULL CHECK (length(ref) BETWEEN 1 AND 64),", "    ref TEXT NOT NULL,"]),
  m(CUR, "schema", ["    UNIQUE (tenant, ref)\n", "    UNIQUE (ref)\n"]),
  m(CUR, "schema", ["    UNIQUE (tenant, ref)\n", "    UNIQUE (tenant, ref, currency)\n"]),
  m(CUR, "schema", ["    tenant TEXT NOT NULL,\n", "    tenant TEXT,\n"]),
  m(CUR, "schema", ["    supplier_tenant TEXT NOT NULL,\n", "    supplier_tenant TEXT,\n"]),
  m(CUR, "schema", ["    UNIQUE (tenant, ref)\n  ) STRICT;", "    UNIQUE (tenant, ref)\n  );"]),
  m(CUR, "schema", ["    order_seq INTEGER NOT NULL REFERENCES orders (seq),", "    order_seq INTEGER NOT NULL,"]),
  m(CUR, "schema", ["    PRIMARY KEY (order_seq, line_no)\n  ) STRICT;", "    PRIMARY KEY (order_seq, line_no)\n  );"]),
  m(CUR, "schema", ["    PRIMARY KEY (order_seq, line_no)", "    PRIMARY KEY (order_seq)"]),
  m(CUR, "schema", ["seq INTEGER PRIMARY KEY AUTOINCREMENT,", "seq INTEGER PRIMARY KEY,"]),
  m(CUR, "map", ["  guarded(() => db.prepare(`INSERT INTO orders\n    (tenant, ref, supplier_tenant, currency) VALUES ('t-a', 'PO-1', 't1', ?)`)\n    .run(currency));", "  db.prepare(`INSERT INTO orders\n    (tenant, ref, supplier_tenant, currency) VALUES ('t-a', 'PO-1', 't1', ?)`)\n    .run(currency);"], ["import {\n  guarded,\n} from \"../../../../acme-orders/api-nest/src/data/sqlite-errors.mts\";\n", ""]),
  m(CUR, "map", ["    (tenant, ref, supplier_tenant, currency) VALUES ('t-a', 'PO-1', 't1', ?)`)\n    .run(currency));", "    (tenant, ref, supplier_tenant, currency) VALUES ('t-a', 'PO-1', 't1', ?)`)\n    .run(currency.trim()));"]),
  m(CUR, "map", ["VALUES ('t-a', 'PO-1', 't1', ?)", "VALUES ('t-a', 'PO-1', 't1', upper(?))"]),
  m(TEN, "test", ["  if ((await as(\"t-b\", () => repo.get(\"PO-1\"))) !== undefined) return false;\n", ""]),
  m(TEN, "test", ["  if ((await refs(\"t-b\")).length !== 0) return false;\n", ""]),
  m(TEN, "test", ["  if ((await exported(\"t-b\")).length !== 0) return false;\n", ""]),
  m(TEN, "test", ["  await as(\"t-ab\", () => repo.put(one(\"PO-2\")));\n", ""]),
  m(TEN, "test", ["  await as(\"t-ab\", () => repo.put(one(\"PO-2\")));", "  await as(\"t-x\", () => repo.put(one(\"PO-2\")));"]),
  m(TEN, "test", ["  await as(\"t-a\", () => repo.put(one(\"PO-1\")));", "  await as(\"t-ab\", () => repo.put(one(\"PO-1\")));"]),
  m(TEN, "test", ["  return (await refs(\"t-a\")).join() === \"PO-1\"\n    && (await exported(\"t-a\")).join() === \"PO-1\";", "  return (await refs(\"t-a\")).length === 1\n    && (await exported(\"t-a\")).join() === \"PO-1\";"]),
  m(TEN, "test", ["  return (await refs(\"t-a\")).join() === \"PO-1\"\n    && (await exported(\"t-a\")).join() === \"PO-1\";", "  return (await exported(\"t-a\")).join() === \"PO-1\";"]),
  m(TEN, "test", ["  return (await refs(\"t-a\")).join() === \"PO-1\"\n    && (await exported(\"t-a\")).join() === \"PO-1\";", "  return (await refs(\"t-a\")).join() === \"PO-1\";"]),
  m(TEN, "test", ["  return (await refs(\"t-a\")).join() === \"PO-1\"\n    && (await exported(\"t-a\")).join() === \"PO-1\";", "  return true;"]),
  m(TEN, "test", ["repo.list(0, 10)", "repo.list(0, 1)"]),
  m(TEN, "test", ["  const refs = async (id: string): Promise<string[]> =>\n    (await as(id, () => repo.list(0, 10))).items.map((e) => e.order.ref);", "  const refs = async (id: string): Promise<string[]> =>\n    (await as(id, () => repo.list(0, 10))).items.map((e) => e.order.ref).slice(0, 1);"]),
  m(TEN, "test", ["      current = \"\";\n", ""]),
  m(TEN, "given", ["  const repo = make(() => current);", "  const repo = make(() => current || \"t-a\");"]),
  m(REC, "event", ["    this.transactions.afterCommit(() => emit(\"received 2\"));", "    emit(\"received 2\");"]),
  m(REC, "event", ["    this.transactions.afterCommit(() => emit(\"received 2\"));\n", ""]),
  m(REC, "event", ["emit(\"received 2\")", "emit(\"received 3\")"]),
  m(REC, "event", ["    this.transactions.afterCommit(() => emit(\"received 2\"));", "    this.transactions.afterCommit(() => emit(\"received 2\"));\n    this.transactions.afterCommit(() => emit(\"received 2\"));"]),
  m(REC, "event", ["    this.transactions.afterCommit(() => emit(\"received 2\"));", "    setTimeout(() => emit(\"received 2\"), 0);"]),
  m(REC, "unit", ["  @Transactional()\n", ""]),
  m(REC, "route", ["  @HttpCode(HttpStatus.CREATED)\n", ""]),
  m(REC, "route", ["@Controller(\"receipts\")", "@Controller(\"receipt\")"]),
  m(REC, "route", ["  @Post()\n", "  @Get()\n"], ["import { Controller, HttpCode, HttpStatus, Inject, Post, Query }", "import { Controller, Get, HttpCode, HttpStatus, Inject, Post, Query }"]),
  m(REC, "route", ["@HttpCode(HttpStatus.CREATED)", "@HttpCode(HttpStatus.OK)"]),
  m(REC, "route", ["    return { received: 2 };", "    return { received: 3 };"]),
  m(REC, "orders", ["await this.repository.put(one(\"R-2\",", "await this.repository.put(one(\"R-1\","]),
  m(REC, "orders", ["await this.repository.put(one(\"R-1\", mug));\n", ""]),
  m(REC, "orders", ["const none = [{ sku: \"MUG\", quantity: 0,", "const none = [{ sku: \"MUG\", quantity: 1,"]),
  m(REC, "orders", ["bad === undefined ? mug : none", "bad === \"1\" ? mug : none"]),
  m(REC, "orders", ["bad === undefined ? mug : none", "mug"]),
  m(REC, "orders", ["bad === undefined ? mug : none", "none"]),
  m(BRK, "restored", ["    // the line `if (!unit.open) throw new UnitEndedError();` was here\n", "    if (!unit.open) throw new UnitEndedError();\n"], ["import type {\n  CurrentUnit,\n} from", "import {\n  CurrentUnit, UnitEndedError,\n} from"]),
  m(BRK, "silent drop", ["    // the line `if (!unit.open) throw new UnitEndedError();` was here\n", "    if (!unit.open) return;\n"]),
  m(BRK, "second break", ["    return this.current.get()?.writes.get(ref) ?? this.adapter.get(ref);", "    return this.adapter.get(ref);"]),
  m(BRK, "second break", ["    if (unit === undefined) return this.adapter.putAll(orders);\n", ""]),
  m(BRK, "second break", ["    for (const order of orders) unit.writes.set(order.ref, order);", "    for (const order of orders) void order;"]),
  m(BRK, "second break", ["    for (const order of orders) unit.writes.set(order.ref, order);", "    for (const order of orders) unit.writes.set(order.ref, order);\n    await this.adapter.putAll(orders);"]),
  m(BRK, "second break", ["unit.writes.set(order.ref, order)", "unit.writes.set(\"x\", order)"]),
  m(BRK, "unused path", ["    return this.adapter.list(afterPosition, limit);", "    return Promise.resolve({ items: [], more: false });"]),
  m(BRK, "unused path", ["    return this.adapter.exportLines();", "    return this.adapter.exportLines().take(0);"]),
  m(BRK, "suite", ["export function broken(adapter: OrderRepository, current: CurrentUnit): OrderRepository {\n  return new CopyOfUnitRepository(adapter, current);", "export function broken(adapter: OrderRepository, current: CurrentUnit): OrderRepository {\n  return adapter;"]),
].map((x, i) => ({ id: i + 1, ...x }));

const [mode, root, target, idText] = process.argv.slice(2);
function change(mutant, text) {
  return mutant.edits.reduce((out, [from, to]) => {
    const first = out.indexOf(from);
    if (first < 0 || out.indexOf(from, first + 1) >= 0) {
      throw new Error(`mutant ${mutant.id}: "${from.trim()}" is not there exactly once`);
    }
    return out.slice(0, first) + to + out.slice(first + from.length);
  }, text);
}
const lineOf = (mutant, text) =>
  text.slice(0, text.indexOf(mutant.edits[0][0])).split("\n").length;
if (mode === "list") {
  for (const mutant of MUTANTS) {
    const text = readFileSync(join(root, mutant.file), "utf8");
    change(mutant, text); // validates every edit
    const [from, to] = mutant.edits[0];
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: from.trim(), to: to.trim() === "" ? "(deleted)" : to.trim(),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  writeFileSync(join(target, mutant.file),
    change(mutant, readFileSync(join(root, mutant.file), "utf8")));
  console.log("ok");
}
