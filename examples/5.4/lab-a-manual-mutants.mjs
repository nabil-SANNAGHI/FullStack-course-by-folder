// file: examples/5.4/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.4.11), copied from
// examples/5.3/lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does
// not make, because they touch a decorator, a pipe list, a schema option, a route path,
// an error code or a module list. Each has a class and one or more exact text edits; an
// edit whose text is not in the file exactly once stops the listing. A file that ends in
// .json is not parse-checked (tsconfig files hold comments). Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const CONTROLLER = "api-nest/src/orders/orders.controller.mts";
const SERVICE = "api-nest/src/orders/orders.service.mts";
const DTO = "api-nest/src/orders/orders.dto.mts";
const MODULE = "api-nest/src/orders/orders.module.mts";
const BODY = `@Body({ schema: orderBody, pipes: [coded("INVALID_ORDER")] })`;
const QUERY = `@Query({ schema: listQuery, pipes: [coded("INVALID_QUERY")] })`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // the controller: pipes and schemas on the two validated parameters
  m(CONTROLLER, "pipe removed", [BODY, `@Body({ schema: orderBody })`]),
  m(CONTROLLER, "pipe removed", [QUERY, `@Query({ schema: listQuery })`]),
  m(CONTROLLER, "schema removed", [BODY, `@Body({ pipes: [coded("INVALID_ORDER")] })`]),
  m(CONTROLLER, "schema removed", [QUERY, `@Query({ pipes: [coded("INVALID_QUERY")] })`]),
  m(CONTROLLER, "schemas swapped",
    [BODY, `@Body({ schema: listQuery, pipes: [coded("INVALID_ORDER")] })`],
    [QUERY, `@Query({ schema: orderBody, pipes: [coded("INVALID_QUERY")] })`]),
  m(CONTROLLER, "pipe unconfigured", [`pipes: [coded("INVALID_ORDER")]`,
    `pipes: [new StandardSchemaValidationPipe()]`]),
  m(CONTROLLER, "pipe unconfigured", [`pipes: [coded("INVALID_QUERY")]`,
    `pipes: [new StandardSchemaValidationPipe()]`]),
  // the error codes and the factory
  m(CONTROLLER, "codes swapped",
    [BODY, `@Body({ schema: orderBody, pipes: [coded("INVALID_QUERY")] })`],
    [QUERY, `@Query({ schema: listQuery, pipes: [coded("INVALID_ORDER")] })`]),
  m(CONTROLLER, "code", [`coded("INVALID_ORDER")`, `coded("INVALID_BODY")`]),
  m(CONTROLLER, "code", [`coded("INVALID_QUERY")`, `coded("INVALID_LIMIT")`]),
  m(CONTROLLER, "factory", [`    exceptionFactory: (issues) => new BadRequestException(
      { error: { code, message: issues.map((issue) => issue.message).join("; ") } }),
`, ``]),
  m(CONTROLLER, "factory", [`{ error: { code, message: issues`, `{ error: { code, text: issues`]),
  m(CONTROLLER, "factory", [`.join("; ")`, `.join(", ")`]),
  m(CONTROLLER, "factory", [`issues.map((issue) => issue.message)`,
    `issues.slice(0, 1).map((issue) => issue.message)`]),
  // the status code and the response object
  m(CONTROLLER, "status", [`  @HttpCode(HttpStatus.CREATED)\n`, ``]),
  m(CONTROLLER, "status", [`@HttpCode(HttpStatus.CREATED)`, `@HttpCode(HttpStatus.OK)`]),
  m(CONTROLLER, "decorator order", [`  @Post()\n  @HttpCode(HttpStatus.CREATED)\n`,
    `  @HttpCode(HttpStatus.CREATED)\n  @Post()\n`]),
  m(CONTROLLER, "passthrough", [`@Res({ passthrough: true })`, `@Res()`]),
  m(CONTROLLER, "location", [`encodeURIComponent(order.ref)`, `order.ref`]),
  m(CONTROLLER, "location", [`\`/orders/\${encodeURIComponent`, `\`/order/\${encodeURIComponent`]),
  m(CONTROLLER, "location", [`res.location(`, `res.set("x-location", `]),
  m(CONTROLLER, "created body", [`return { ref: order.ref };`, `return { ref: "x" };`]),
  m(CONTROLLER, "created body", [`return { ref: order.ref };`, `return order;`]),
  // the routes
  m(CONTROLLER, "route", [`@Controller("orders")`, `@Controller("order")`]),
  m(CONTROLLER, "route", [`@Controller("orders")\n`, ``]),
  m(CONTROLLER, "route", [`  @Post()\n`, `  @Put()\n`], [`Post,`, `Post, Put,`]),
  m(CONTROLLER, "route", [`@Get(":ref")`, `@Get(":id")`]),
  m(CONTROLLER, "route", [`@Param("ref")`, `@Param("id")`]),
  m(CONTROLLER, "route", [`@Param("ref") ref: string`, `@Param() ref: string`]),
  m(CONTROLLER, "route", [`  @Get()\n  list(`, `  @Get(":ref")\n  list(`]),
  m(CONTROLLER, "wrong source", [QUERY, `@Body({ schema: listQuery, pipes: [coded("INVALID_QUERY")] })`]),
  // not found and forwarding
  m(CONTROLLER, "not found code", [`code: "NOT_FOUND"`, `code: "NOT_FOUNDX"`]),
  m(CONTROLLER, "not found", [`throw new NotFoundException({ error: { code: "NOT_FOUND" } });`,
    `return undefined as never;`]),
  m(CONTROLLER, "list forwarding", [`this.orders.list(query)`, `this.orders.list({ limit: query.limit })`]),
  m(CONTROLLER, "list forwarding", [`this.orders.list(query)`, `this.orders.list({ limit: 20 })`]),
  m(CONTROLLER, "find forwarding", [`this.orders.find(ref)`, `this.orders.find(ref.toUpperCase())`]),
  m(CONTROLLER, "constructor type", [`constructor(orders: OrdersService)`,
    `constructor(orders: Object)`]),
  // the service
  m(SERVICE, "decorator", [`@Injectable()\n`, ``]),
  m(SERVICE, "token", [`@Inject(ORDER_STORE) store: OrderStore,\n    @Inject(LOGGER) logger: Logger,`,
    `@Inject(LOGGER) store: OrderStore,\n    @Inject(ORDER_STORE) logger: Logger,`]),
  m(SERVICE, "token", [`@Inject(CONFIG) config: Config`, `@Inject(LOGGER) config: Config`]),
  m(SERVICE, "message", [`"order placed"`, `"order placedX"`]),
  m(SERVICE, "logged ref", [`{ ref: order.ref }`, `{ ref: "x" }`]),
  m(SERVICE, "logged ref", [`{ ref: order.ref }`, `{}`]),
  m(SERVICE, "level", [`this.logger.info(`, `this.logger.debug(`]),
  m(SERVICE, "order", [`    await this.orders.place(order);\n    this.logger.info("order placed", { ref: order.ref });\n`,
    `    this.logger.info("order placed", { ref: order.ref });\n    await this.orders.place(order);\n`]),
  m(SERVICE, "log name", [`path.join(config.DATA_DIR, LOG_NAME)`, `path.join(config.DATA_DIR, "orders.log")`]),
  m(SERVICE, "log folder", [`path.join(config.DATA_DIR, LOG_NAME)`, `path.join(".", LOG_NAME)`]),
  m(SERVICE, "find", [`return this.orders.find(ref);`, `return undefined;`]),
  m(SERVICE, "list", [`return this.orders.list(query);`, `return this.orders.list({ limit: query.limit });`]),
  m(SERVICE, "list", [`return this.orders.list(query);`, `return this.orders.list({ ...query, limit: 1 });`]),
  m(SERVICE, "export", [`return this.orders.exportLines();`, `return createReadStream("/dev/null");`]),
  m(SERVICE, "composition", [`storeRepository(store, lines)`, `storeRepository(store, () => createReadStream("/dev/null"))`]),
  // the dto and the module
  m(DTO, "re-export", [`export { listQuery, orderBody };`,
    `export { listQuery as orderBody, orderBody as listQuery };`]),
  m(DTO, "re-export", [`export { listQuery, orderBody };`, `export { orderBody };`]),
  m(MODULE, "controllers", [`controllers: [OrdersController],`, `controllers: [],`]),
  m(MODULE, "controllers", [`  controllers: [OrdersController],\n`, ``]),
  m(MODULE, "providers", [`providers: [OrdersService],`, `providers: [],`]),
  m(MODULE, "exports", [`exports: [OrdersService],`, `exports: [],`]),
  // a request that never answers, with a timer that keeps the process alive: a hang
  m(CONTROLLER, "hang", [`    await this.orders.place(order);\n`,
    `    await new Promise(() => setInterval(() => {}, 1000));\n    await this.orders.place(order);\n`]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. The
// stripped text is NOT run through `node --check`, as 5.2's copy did: it keeps the
// decorators, which V8 rejects, so that second step failed every decorated file (the
// first run of this probe skipped 53 of 73 candidates that way). A mutant that parses
// but does not compile is caught by the build step of probe-lab-a-mutants.sh.
function parses(file, text) {
  if (file.endsWith(".json")) return true;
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
