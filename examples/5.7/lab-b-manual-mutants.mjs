// file: examples/5.7/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.7.12), in the shape of
// examples/5.7/lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does
// not make, because they move a statement, change a binding, a metadata check, a schema
// bound or an interceptor's place. Each has a class and one or more exact text edits; an
// edit whose text is not in the file exactly once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.7.12).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const UNIT = `${S}data/transaction.mts`;
const INTERCEPTOR = `${S}data/transactional.mts`;
const DATA = `${S}data/data.module.mts`;
const SERVICE = `${S}orders/orders.service.mts`;
const CONTROLLER = `${S}orders/orders.controller.mts`;
const DTO = `${S}orders/orders.dto.mts`;
const PIPELINE = `${S}pipeline/pipeline.module.mts`;
const APP = `${S}app.module.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const TRANSACTION = "    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },\n";
const TIMEOUT = "    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },\n";
const LOGGING = "    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },\n";
const COMMIT = "      unit.open = false;\n" +
  "      await this.adapter.putAll([...unit.writes.values()]);\n";
const AFTER = "      for (const callback of unit.afterCommit) callback(); // only after the commit\n";
export const MUTANTS = [
  // the unit and its manager
  m(UNIT, "commit before the work",
    ["      const result = await this.current.storage.run(unit, work);\n" + COMMIT,
      "      await this.adapter.putAll([...unit.writes.values()]);\n" +
      "      const result = await this.current.storage.run(unit, work);\n" +
      "      unit.open = false;\n"]),
  m(UNIT, "unit stays open after the work", [COMMIT,
    "      await this.adapter.putAll([...unit.writes.values()]);\n"]),
  m(UNIT, "unit not ended in finally",
    ["      unit.open = false; // a failure, or a handler that outlived its answer\n", ""]),
  m(UNIT, "nested run opens a second unit",
    ["    if (this.current.get()?.open === true) return work();\n", ""]),
  m(UNIT, "ended-unit error removed", ["    if (!unit.open) throw new UnitEndedError();\n", ""]),
  m(UNIT, "ended unit still buffers", ["    if (!unit.open) throw new UnitEndedError();\n",
    "    if (!unit.open) return;\n"]),
  m(UNIT, "error class renamed", ['this.name = "UnitEndedError";', 'this.name = "Error";']),
  m(UNIT, "error message changed",
    ["the unit of work has ended: this write was not stored", "ended"]),
  m(UNIT, "afterCommit runs at once",
    ["    if (unit?.open === true) unit.afterCommit.push(callback);\n    else callback();\n",
      "    callback();\n"]),
  m(UNIT, "afterCommit before the commit",
    [AFTER + "", ""],
    ["      unit.open = false;\n      await this.adapter.putAll",
      "      unit.open = false;\n" + AFTER + "      await this.adapter.putAll"]),
  m(UNIT, "afterCommit in reverse",
    ["for (const callback of unit.afterCommit) callback();",
      "for (const callback of [...unit.afterCommit].reverse()) callback();"]),
  m(UNIT, "afterCommit dropped", ["unit.afterCommit.push(callback)", "void callback"]),
  m(UNIT, "writes keyed by tenant", ["unit.writes.set(order.ref, order)",
    "unit.writes.set(order.tenantId, order)"]),
  m(UNIT, "read ignores the unit",
    ["return this.current.get()?.writes.get(ref) ?? this.adapter.get(ref);",
      "return this.adapter.get(ref);"]),
  m(UNIT, "write outside a unit dropped",
    ["if (unit === undefined) return this.adapter.putAll(orders);",
      "if (unit === undefined) return;"]),
  m(UNIT, "list offset by one",
    ["return this.adapter.list(afterPosition, limit); // committed orders only",
      "return this.adapter.list(afterPosition + 1, limit);"]),
  m(UNIT, "manager commits through the unit repository",
    ['import { ORDER_ADAPTER } from "../tokens.mts";',
      'import { ORDER_REPOSITORY } from "../tokens.mts";'],
    ["@Inject(ORDER_ADAPTER) adapter: OrderRepository, current: CurrentUnit)",
      "@Inject(ORDER_REPOSITORY) adapter: OrderRepository, current: CurrentUnit)"]),
  // the interceptor
  m(INTERCEPTOR, "never transactional", ["    if (marked !== true) return next.handle();\n", ""],
    ["    return from(this.manager.run(() => lastValueFrom(next.handle())));",
      "    return next.handle();"]),
  m(INTERCEPTOR, "always transactional",
    ["    if (marked !== true) return next.handle();\n", ""]),
  m(INTERCEPTOR, "class metadata only", ["[context.getHandler(), context.getClass()]",
    "[context.getClass()]"]),
  m(INTERCEPTOR, "handler metadata only", ["[context.getHandler(), context.getClass()]",
    "[context.getHandler()]"]),
  m(INTERCEPTOR, "metadata value false", ["SetMetadata(TRANSACTIONAL, true)",
    "SetMetadata(TRANSACTIONAL, false)"]),
  m(INTERCEPTOR, "decorator and reader disagree on the key",
    ["SetMetadata(TRANSACTIONAL, true)", 'SetMetadata("acme:other", true)']),
  // the pipeline
  m(PIPELINE, "transaction after the timeout", [TRANSACTION + TIMEOUT, TIMEOUT + TRANSACTION]),
  m(PIPELINE, "transaction before the logging", [TRANSACTION, ""],
    [LOGGING, TRANSACTION + LOGGING]),
  m(PIPELINE, "transaction removed", [TRANSACTION, ""]),
  m(PIPELINE, "timeout removed", [TIMEOUT, ""]),
  // the service
  m(SERVICE, "place logs at once",
    ["    this.transactions.afterCommit(() => {\n" +
      '      this.logger.info("order placed", { ref: order.ref });\n    });',
      '    this.logger.info("order placed", { ref: order.ref });']),
  m(SERVICE, "placeMany logs at once",
    ["      this.transactions.afterCommit(() => {\n" +
      '        this.logger.info("orders placed", { count: orders.length });\n      });',
      '      this.logger.info("orders placed", { count: orders.length });']),
  m(SERVICE, "placeMany count off", ["{ count: orders.length }", "{ count: orders.length + 1 }"]),
  m(SERVICE, "placeMany without a unit",
    ["    return this.transactions.run(async () => {\n", "    return (async () => {\n"],
    ['        this.logger.info("orders placed", { count: orders.length });\n      });\n    });',
      '        this.logger.info("orders placed", { count: orders.length });\n      });\n    })();']),
  m(SERVICE, "placeMany puts in one call",
    ["      for (const order of orders) await this.repository.put(order);\n",
      "      await this.repository.putAll(orders);\n"]),
  m(SERVICE, "placeMany stores the first order only",
    ["      for (const order of orders) await this.repository.put(order);\n",
      "      for (const order of orders.slice(0, 1)) await this.repository.put(order);\n"]),
  m(SERVICE, "cursor check removed", ["      if (cursor.createdAtMs < 1 || at.items[0]?.order.ref !== cursor.id) {\n" +
    '        throw new AppError("INVALID_INPUT", "cursor does not match");\n      }\n', ""]),
  m(SERVICE, "log before the write", ["    await this.repository.put(order);\n    this.transactions",
    "    this.transactions"],
    ["      this.logger.info(\"order placed\", { ref: order.ref });\n    });\n  }\n\n  // Several",
      "      this.logger.info(\"order placed\", { ref: order.ref });\n    });\n" +
      "    await this.repository.put(order);\n  }\n\n  // Several"]),
  // the controller and the schema
  m(CONTROLLER, "batch route not transactional", ['  @Post("batch")\n  @Transactional()\n',
    '  @Post("batch")\n']),
  m(CONTROLLER, "batch answers the request count", ["return { stored: body.orders.length };",
    "return { stored: 1 };"]),
  m(CONTROLLER, "batch status 200", ['  @Post("batch")\n  @Transactional()\n  @HttpCode(HttpStatus.CREATED)\n',
    '  @Post("batch")\n  @Transactional()\n']),
  m(CONTROLLER, "batch 405 allows the wrong method", ['throw new MethodNotAllowed("POST");',
    'throw new MethodNotAllowed("GET");']),
  m(CONTROLLER, "batch 405 removed", ['  @All("batch")\n  otherOnBatch(): never {\n' +
    '    throw new MethodNotAllowed("POST");\n  }\n\n', ""]),
  m(DTO, "minimum zero", [".min(1).max(100)", ".min(0).max(100)"]),
  m(DTO, "minimum two", [".min(1).max(100)", ".min(2).max(100)"]),
  m(DTO, "maximum 101", [".min(1).max(100)", ".min(1).max(101)"]),
  m(DTO, "maximum 99", [".min(1).max(100)", ".min(1).max(99)"]),
  m(DTO, "no maximum", [".min(1).max(100)", ".min(1)"]),
  m(DTO, "orders not checked by the schema", ["z.array(orderBody)", "z.array(z.unknown())"]),
  m(DTO, "a repeated ref allowed",
    ["\n  .refine((b) => new Set(b.orders.map((o) => o.ref)).size === b.orders.length,\n" +
      '    { message: "a ref appears twice in the batch", path: ["orders"] });', ";"]),
  m(DTO, "repeated refs not compared",
    ["new Set(b.orders.map((o) => o.ref)).size === b.orders.length", "true"]),
  // the module and the root module
  m(DATA, "feature gets the raw adapter", ["new UnitRepository(adapter, current)", "adapter"]),
  m(DATA, "manager not exported", ["exports: [ORDER_REPOSITORY, TransactionManager],",
    "exports: [ORDER_REPOSITORY],"]),
  m(DATA, "current unit not provided", ["        CurrentUnit,\n        TransactionManager,\n",
    "        TransactionManager,\n"]),
  m(DATA, "unit repository takes another unit", ["new UnitRepository(adapter, current)",
    "new UnitRepository(adapter, new CurrentUnit())"]),
  m(DATA, "close removed", ["if (this.db.isOpen) this.db.close();", ""]),
  m(DATA, "filename ignored", ["new DatabaseSync(options.filename ?? \":memory:\")",
    'new DatabaseSync(":memory:")']),
  m(DATA, "branch swapped", ['case "memory":', 'case "sqlite":']),
  m(APP, "batch body not parsed", ['        { path: "orders/batch", method: RequestMethod.POST },\n', ""]),
  m(APP, "batch body parsed for every method",
    ['{ path: "orders/batch", method: RequestMethod.POST }',
      '{ path: "orders/batch", method: RequestMethod.ALL }']),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-b-mutants.sh.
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
