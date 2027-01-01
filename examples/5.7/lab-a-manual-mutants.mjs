// file: examples/5.7/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.7.11), copied from
// examples/5.6/lab-a-manual-mutants.mjs (Section 5.6.11): the changes the generator of
// mutate.mjs does not make, because they touch a SQL text, a binding, a key, a module
// option or an error class. Each has a class and one or more exact text edits; an edit
// whose text is not in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.7.11).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const MEMORY = `${S}data/memory-adapter.mts`;
const FILE = `${S}data/file-adapter.mts`;
const SQLITE = `${S}data/sqlite-adapter.mts`;
const ROWS = `${S}data/order-rows.mts`;
const ERRORS = `${S}data/sqlite-errors.mts`;
const LINES = `${S}data/order-lines.mts`;
const DATA = `${S}data/data.module.mts`;
const SERVICE = `${S}orders/orders.service.mts`;
const CONTROLLER = `${S}orders/orders.controller.mts`;
const APP = `${S}app.module.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const READ_PREFIX = "const prefix = `${tenant()}:`; // read now: the stream is read later";
const PUT_PREFIX = "const prefix = `${tenant()}:`;\n    for (const order of validated(input)) {";
const GET_KEY = "store.get(`${tenant()}:${ref}`)";
export const MUTANTS = [
  // the memory adapter: the tenant picks the Map
  m(MEMORY, "tenant ignored", ["const id = options.tenant();", 'const id = "";']),
  m(MEMORY, "fail open", ["const id = options.tenant();",
    'const id = (() => { try { return options.tenant(); } catch { return "x"; } })();']),
  m(MEMORY, "position base", ["position: orders.size + 1", "position: orders.size"]),
  m(MEMORY, "update moves", ["known.order = order;",
    "orders.delete(order.ref);\n        orders.set(order.ref, { position: orders.size + 1, order });"]),
  m(MEMORY, "validation removed", ["const all = validated(input);", "const all = [...input];"]),
  m(MEMORY, "export of all tenants",
    ["Readable.from([...mine().values()].map((e) => line(e.order)))",
      "Readable.from([...byTenant.values()].flatMap((o) => [...o.values()])" +
        ".map((e) => line(e.order)))"]),
  // the file adapter: the key prefix
  m(FILE, "separator dropped", [READ_PREFIX,
    "const prefix = tenant(); // read now: the stream is read later"]),
  m(FILE, "separator dropped", [PUT_PREFIX,
    "const prefix = tenant();\n    for (const order of validated(input)) {"]),
  m(FILE, "separator dropped", [GET_KEY, "store.get(`${tenant()}${ref}`)"]),
  m(FILE, "prefix removed", [GET_KEY, "store.get(ref)"]),
  m(FILE, "prefix removed", ["ref: prefix + order.ref", "ref: order.ref"]),
  m(FILE, "filter forced", ["row.ref.startsWith(prefix)", "true"]),
  m(FILE, "prefix kept on read",
    ["found === undefined ? undefined : { ...found, ref }", "found"]),
  m(FILE, "prefix kept on export", ["ref: row.ref.slice(prefix.length)", "ref: row.ref"]),
  m(FILE, "validation removed", ["for (const order of validated(input)) {",
    "for (const order of input) {"]),
  m(FILE, "validate all first dropped", ["for (const order of validated(input)) {",
    "for (const order of input) {\n      validated([order]);"]),
  m(FILE, "list over the shared log", ["storeRepository(store, exportLines)",
    "storeRepository(store, lines)"]),
  m(FILE, "eager reader", ["for await (const text of createInterface({ input: lines() })) {",
    "for await (const text of reader) {"],
    ["    return Readable.from(async function* () {",
      "    const reader = createInterface({ input: lines() });\n" +
        "    return Readable.from(async function* () {"]),
  // the SQL adapter: the statements
  m(SQLITE, "tenant condition dropped", ["WHERE tenant = ? AND ref = ?", "WHERE ref = ?"],
    ["byRef.get(id, ref)", "byRef.get(ref)"]),
  m(SQLITE, "tenant condition dropped", ["WHERE tenant = ? AND seq > ?", "WHERE seq > ?"],
    ["after.all(id, afterPosition, limit + 1)", "after.all(afterPosition, limit + 1)"]),
  m(SQLITE, "tenant condition dropped",
    ["WHERE tenant = ? ORDER BY seq`", "ORDER BY seq`"],
    ["rows.iterate(id)", "rows.iterate()"]),
  m(SQLITE, "order by removed", ["ORDER BY seq LIMIT ?", "LIMIT ?"]),
  m(SQLITE, "upsert does nothing", ["ON CONFLICT (tenant, ref) DO UPDATE SET\n" +
    "    supplier_tenant = excluded.supplier_tenant, currency = excluded.currency\n" +
    "    RETURNING seq", "ON CONFLICT (tenant, ref) DO NOTHING\n    RETURNING seq"]),
  m(SQLITE, "limit plus one", ["after.all(id, afterPosition, limit + 1)",
    "after.all(id, afterPosition, limit)"]),
  m(SQLITE, "rollback removed",
    ['if (db.isTransaction) db.exec("ROLLBACK"); // the engine may have rolled back', ""]),
  m(SQLITE, "rollback unconditional",
    ["if (db.isTransaction) db.exec(\"ROLLBACK\");", "db.exec(\"ROLLBACK\");"]),
  m(SQLITE, "tenant joined into the text",
    ["const rows = after.all(id, afterPosition, limit + 1);",
      "const rows = db.prepare(`SELECT ${COLUMNS} FROM orders WHERE tenant = '${id}'" +
        " AND seq > ${afterPosition} ORDER BY seq LIMIT ${limit + 1}`).all();"]),
  m(SQLITE, "error not translated", ["guarded(() => write(id, orders));",
    "write(id, orders);"]),
  m(SQLITE, "error not translated on read", ["return guarded(() => {\n        const head",
    "return (() => {\n        const head"],
    ["        return head === undefined ? undefined : read(head);\n      });",
      "        return head === undefined ? undefined : read(head);\n      })();"]),
  m(SQLITE, "export error not translated", ["throw toDataError(error);", "throw error;"]),
  m(SQLITE, "schema error not translated", ["guarded(() => db.exec(SCHEMA));",
    "db.exec(SCHEMA);"]),
  // the mapper and the schema
  m(ROWS, "no sort", ["const sorted = [...lineRows]\n" +
    "    .sort((a, b) => Number(a[\"line_no\"]) - Number(b[\"line_no\"]));",
    "const sorted = [...lineRows];"]),
  m(ROWS, "gap accepted", ["throw new MapperError(`order ${String(head[\"ref\"])}: no line ${i + 1}`);",
    "return;"]),
  m(ROWS, "wrong column", ['tenantId: String(head["supplier_tenant"]),',
    'tenantId: String(head["ref"]),']),
  m(ROWS, "price coerced", ['unitPrice: String(l["unit_price"]),',
    'unitPrice: Number(l["unit_price"]) as unknown as string,']),
  m(ROWS, "quantity as text", ['quantity: Number(l["quantity"]),',
    'quantity: String(l["quantity"]) as unknown as number,']),
  m(ROWS, "line numbers from zero", ["line_no: i + 1, sku:", "line_no: i, sku:"]),
  m(ROWS, "ref check removed", ["ref TEXT NOT NULL CHECK (length(ref) BETWEEN 1 AND 64),",
    "ref TEXT NOT NULL,"]),
  m(ROWS, "unique removed", ["    UNIQUE (tenant, ref)\n", "    CHECK (1)\n"]),
  m(ROWS, "head columns swapped", ["[o.ref, o.tenantId, o.currency]",
    "[o.ref, o.currency, o.tenantId]"]),
  // error mapping
  m(ERRORS, "mask dropped", ["(e.errcode & 0xff) === 19", "e.errcode === 19"]),
  m(ERRORS, "driver message shown", ['"the order breaks a storage rule",\n      { cause: error })',
    "error.message,\n      { cause: error })"]),
  m(ERRORS, "cause dropped", ['"the order breaks a storage rule",\n      { cause: error })',
    '"the order breaks a storage rule")']),
  m(ERRORS, "cause dropped", ['new AppError("SAVE_FAILED", "", { cause: error })',
    'new AppError("SAVE_FAILED", "")']),
  m(ERRORS, "driver message shown", ['new AppError("SAVE_FAILED", "", { cause: error })',
    'new AppError("SAVE_FAILED", String(error), { cause: error })']),
  m(ERRORS, "code swapped", ['new AppError("SAVE_FAILED", "", { cause: error })',
    'new AppError("INVALID_INPUT", "", { cause: error })']),
  // the order rules shared by two adapters
  m(LINES, "parsed value dropped", ["return parsed.value;", "return order;"]),
  m(LINES, "message changed", ['"the order is not valid"', "parsed.error.message"]),
  m(LINES, "export line without newline", ["`${JSON.stringify(order)}\\n`",
    "JSON.stringify(order)"]),
  // the module
  m(DATA, "binding removed", ["        { provide: ORDER_REPOSITORY, useExisting: ORDER_ADAPTER },\n", ""]),
  m(DATA, "global removed", ["      global: true,\n", ""]),
  m(DATA, "exports removed", ["      exports: [ORDER_REPOSITORY],", "      exports: [],"]),
  m(DATA, "close removed", ["if (this.db.isOpen) this.db.close();", ""]),
  m(DATA, "filename ignored", ["new DatabaseSync(options.filename ?? \":memory:\")",
    'new DatabaseSync(":memory:")']),
  m(DATA, "branch swapped", ['case "memory":', 'case "sqlite":']),
  m(DATA, "tenant module removed", ["      imports: [TenantModule],\n", ""]),
  m(DATA, "tenant source", ["() => context.current()", '() => "t-acme"']),
  // the service
  m(SERVICE, "cursor id not compared", ["at.items[0]?.order.ref !== cursor.id", "false"]),
  m(SERVICE, "next after the page", ["createdAtMs: last.position, id: last.order.ref",
    "createdAtMs: last.position + 1, id: last.order.ref"]),
  m(SERVICE, "log before the write", ["    await this.repository.put(order);\n" +
    '    this.logger.info("order placed", { ref: order.ref });',
    '    this.logger.info("order placed", { ref: order.ref });\n' +
    "    await this.repository.put(order);"]),
  m(CONTROLLER, "await removed", ["const order = await this.orders.find(ref);",
    "const order = this.orders.find(ref);"]),
  // the root module
  m(APP, "store always imported", ['...(adapter === "file" ? [StoreModule.forRoot({ store, exportLines })] : []),',
    "StoreModule.forRoot({ store, exportLines }),"]),
  m(APP, "adapter default", ['const { adapter = "file", sqliteFile } = options;',
    'const { adapter = "memory", sqliteFile } = options;']),
  m(APP, "filename dropped", ["DataModule.register({ adapter, filename: sqliteFile }),",
    "DataModule.register({ adapter }),"]),
  m(APP, "data module removed", ["        DataModule.register({ adapter, filename: sqliteFile }),\n", ""]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-a-mutants.sh.
function parses(file, text) {
  try {
    stripTypeScriptTypes(text);
    return true;
  } catch {
    return false;
  }
}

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
    const cut = (s) => (s.length > 60 ? `${s.trim().slice(0, 57).split("\n")[0]}...` : s.trim());
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: cut(from), to: to.trim() === "" ? "(deleted)" : cut(to),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  const text = change(mutant, readFileSync(join(root, mutant.file), "utf8"));
  if (!parses(mutant.file, text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
