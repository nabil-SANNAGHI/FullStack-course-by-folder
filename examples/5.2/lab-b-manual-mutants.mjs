// file: examples/5.2/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.2.12), the same machinery as
// lab-a-manual-mutants.mjs: the structural changes and the codes, statuses and headers
// the generator of mutate.mjs does not touch (a layer moved or removed, a prefix check
// weakened, a router option dropped, a status changed). Each has a class and one or more
// exact text edits; an edit whose text is not in the file exactly once stops the
// listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = "api-express/src/orders/repository.mts";
const SERVICE = "api-express/src/orders/service.mts";
const CONTROLLER = "api-express/src/orders/controller.mts";
const ROUTER = "api-express/src/orders/router.mts";
const HEALTH = "api-express/src/health/router.mts";
const ALLOWED = "api-express/src/middleware/not-allowed.mts";
const ROOT = "api-express/src/create-app.mts";
const ADAPTER = "api-express/src/app.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // repository.mts
  m(REPO, "position", [`const position = byRef.get(ref)?.position ?? byRef.size + 1;`,
    `const position = byRef.size + 1;`]),
  m(REPO, "position", [`byRef.get(ref)?.position ?? byRef.size + 1;`,
    `byRef.get(ref)?.position ?? byRef.size;`]),
  m(REPO, "more", [`more: items.length < rest.length`, `more: false`]),
  m(REPO, "more", [`more: items.length < rest.length`, `more: true`]),
  m(REPO, "page", [`pageAt(rest, 1, limit)`, `pageAt(rest, 1, 20)`]),
  m(REPO, "delegate", [`get: (ref) => store.get(ref),`, `get: () => undefined,`]),
  m(REPO, "delegate", [`put: (order) => store.put(order),`, `put: async () => {},`]),
  m(REPO, "log order", [`      const rest = [...byRef.values()].filter((e) => e.position > afterPosition);`,
    `      const rest = [...byRef.values()].reverse().filter((e) => e.position > afterPosition);`]),
  // service.mts
  m(SERVICE, "check removed", [`      if (cursor !== undefined) {`, `      if (false) {`]),
  m(SERVICE, "check inverted", [`at.items[0]?.order.ref !== cursor.id`, `at.items[0]?.order.ref === cursor.id`]),
  m(SERVICE, "check weakened", [`cursor.createdAtMs < 1 || `, ``]),
  m(SERVICE, "code", [`"INVALID_INPUT"`, `"SAVE_FAILED"`]),
  m(SERVICE, "message", [`"cursor does not match"`, `"bad cursor"`]),
  m(SERVICE, "limit", [`repository.list(cursor?.createdAtMs ?? 0, limit)`,
    `repository.list(cursor?.createdAtMs ?? 0, 20)`]),
  m(SERVICE, "limit", [`repository.list(cursor.createdAtMs - 1, 1)`,
    `repository.list(cursor.createdAtMs - 1, 2)`]),
  m(SERVICE, "cursor", [`id: last.order.ref })`, `id: "x" })`]),
  m(SERVICE, "cursor", [`createdAtMs: last.position,`, `createdAtMs: last.position + 1,`]),
  m(SERVICE, "delegate", [`place: (order) => repository.put(order),`, `place: async () => {},`]),
  m(SERVICE, "delegate", [`find: (ref) => repository.get(ref),`, `find: () => undefined,`]),
  // controller.mts
  m(CONTROLLER, "status", [`res.status(201).json({ ref: order.ref });`, `res.status(200).json({ ref: order.ref });`]),
  m(CONTROLLER, "status", [`return void res.status(404).json(notFound);`, `return void res.status(400).json(notFound);`]),
  m(CONTROLLER, "status", [`res.status(200).json(order);`, `res.status(201).json(order);`]),
  m(CONTROLLER, "status", [`res.status(200).json(await service.list(`, `res.status(201).json(await service.list(`]),
  m(CONTROLLER, "header", [`      res.set("location", `+"`/orders/${encodeURIComponent(order.ref)}`"+`);\n`, ``]),
  m(CONTROLLER, "header", [`encodeURIComponent(order.ref)`, `order.ref`]),
  m(CONTROLLER, "header", [`.type("application/x-ndjson")`, `.type("text/plain")`]),
  m(CONTROLLER, "code", [`{ error: { code: "NOT_FOUND" } }`, `{ error: { code: "MISSING" } }`]),
  m(CONTROLLER, "forward", [`service.list({ cursor, limit })`, `service.list({ limit })`]),
  m(CONTROLLER, "forward", [`service.list({ cursor, limit })`, `service.list({ cursor, limit: 20 })`]),
  m(CONTROLLER, "forward", [`service.find(req.params.ref)`, `service.find("PO-1")`]),
  // router.mts: paths, method tables, middleware order
  m(ROUTER, "layer removed", [`      declaredLength(bodyLimit),\n`, ``]),
  { ...m(ROUTER, "layer order", [`      declaredLength(bodyLimit),\n      express.json({ limit: bodyLimit }),\n`,
    `      express.json({ limit: bodyLimit }),\n      declaredLength(bodyLimit),\n`]),
    show: ["declaredLength before express.json", "declaredLength after express.json"] },
  m(ROUTER, "layer removed", [`      validate({ body: orderBody }, { body: "INVALID_ORDER" }),\n`, ``]),
  m(ROUTER, "layer removed", [`.get(validate({ query: listQuery }), controller.list)`,
    `.get(controller.list)`]),
  m(ROUTER, "code", [`{ body: "INVALID_ORDER" }`, `{}`]),
  m(ROUTER, "limit", [`express.json({ limit: bodyLimit })`, `express.json()`]),
  m(ROUTER, "allow", [`.all(notAllowed("GET, POST"))`, `.all(notAllowed("POST"))`]),
  m(ROUTER, "allow", [`.all(notAllowed("GET, POST"))`, `.all(notAllowed("GET"))`]),
  m(ROUTER, ".all removed", [`    )\n    .all(notAllowed("GET, POST"));`, `    );`]),
  m(ROUTER, ".all removed", [`    .get(controller.get)\n    .all(notAllowed("GET"));`, `    .get(controller.get);`]),
  m(ROUTER, ".all removed", [`    .get(controller.export)\n    .all(notAllowed("GET"));`, `    .get(controller.export);`]),
  { ...m(ROUTER, "route order", [`  router.route("/orders/export")
    .get(controller.export)
    .all(notAllowed("GET"));

  router.route("/orders/:ref")
    .get(controller.get)
    .all(notAllowed("GET"));
`, `  router.route("/orders/:ref")
    .get(controller.get)
    .all(notAllowed("GET"));

  router.route("/orders/export")
    .get(controller.export)
    .all(notAllowed("GET"));
`]), show: ["export before :ref", ":ref before export"] },
  m(ROUTER, "option", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ caseSensitive: true })`]),
  m(ROUTER, "option", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ strict: true })`]),
  // create-app.mts: the layers, the settings, the prefix rule
  m(ROOT, "layer removed", [`  app.use(errorHandler(logger));\n`, ``]),
  m(ROOT, "layer removed", [`  app.use(notFound);\n`, ``]),
  m(ROOT, "layer removed", [`  app.use(requestContext());\n`, ``]),
  m(ROOT, "layer removed", [`  app.use(accessLog(logger));\n`, ``]),
  m(ROOT, "layer removed", [`  app.use(healthRouter());\n`, ``]),
  { ...m(ROOT, "layer order", [`  app.use(prefix, ordersRouter(controller, { bodyLimit }));
  app.use(notFound);
  app.use(errorHandler(logger));
`, `  app.use(prefix, ordersRouter(controller, { bodyLimit }));
  app.use(errorHandler(logger));
  app.use(notFound);
`]), show: ["errorHandler after notFound", "errorHandler before notFound"] },
  { ...m(ROOT, "layer order", [`  app.use(prefix, ordersRouter(controller, { bodyLimit }));
  app.use(notFound);
  app.use(errorHandler(logger));
`, `  app.use(errorHandler(logger));
  app.use(prefix, ordersRouter(controller, { bodyLimit }));
  app.use(notFound);
`]), show: ["errorHandler after the router", "errorHandler before the router"] },
  { ...m(ROOT, "layer order", [`  app.use(requestContext());
  app.use(accessLog(logger));
`, `  app.use(accessLog(logger));
  app.use(requestContext());
`]), show: ["requestContext before accessLog", "accessLog before requestContext"] },
  m(ROOT, "prefix", [`app.use(prefix, ordersRouter(controller, { bodyLimit }));`,
    `app.use(ordersRouter(controller, { bodyLimit }));`]),
  m(ROOT, "prefix", [`app.use(healthRouter());`, `app.use(prefix, healthRouter());`]),
  m(ROOT, "prefix check", [`/^(\\/[\\w.-]+)*$/`, `/^(\\/[\\w.-]+)*/`]),
  m(ROOT, "prefix check", [`/^(\\/[\\w.-]+)*$/`, `/(\\/[\\w.-]+)*$/`]),
  m(ROOT, "prefix check", [`/^(\\/[\\w.-]+)*$/`, `/^(\\/[\\w.-]*)*$/`]),
  m(ROOT, "prefix check", [`/^(\\/[\\w.-]+)*$/`, `/^(\\/[\\w-]+)*$/`]),
  m(ROOT, "prefix check", [`prefix !== "/" && !PREFIX.test(prefix)`, `!PREFIX.test(prefix)`]),
  m(ROOT, "prefix check", [`prefix !== "/" && !PREFIX.test(prefix)`, `false`]),
  m(ROOT, "prefix check", [`throw new RangeError(`, `throw new TypeError(`]),
  m(ROOT, "setting", [`  app.enable("case sensitive routing");\n`, ``]),
  { ...m(ROOT, "setting", [`  app.enable("case sensitive routing");\n`,
    `  app.enable("case sensitive routing");\n  app.enable("strict routing");\n`]),
    show: [`app.enable("case sensitive routing");`, `adds app.enable("strict routing");`] },
  m(ROOT, "setting", [`  app.disable("x-powered-by");\n`, ``]),
  m(ROOT, "setting", [`  app.set("etag", false);\n`, ``]),
  m(ROOT, "default", [`bodyLimit = 1_048_576`, `bodyLimit = 1_048_575`]),
  m(ROOT, "forward", [`ordersRouter(controller, { bodyLimit })`, `ordersRouter(controller, { bodyLimit: 1_048_576 })`]),
  // app.mts: the adapter
  m(ADAPTER, "adapter", [`logger: options.logger ?? silentLogger,`, `logger: silentLogger,`]),
  m(ADAPTER, "adapter", [`    bodyLimit: options.bodyLimit,\n`, ``]),
  m(ADAPTER, "adapter", [`storeRepository(options.store, options.exportLines)`,
    `storeRepository(options.store, () => options.exportLines())`]),
  // health/router.mts and not-allowed.mts
  m(HEALTH, "status", [`res.status(200).json({ status: "ok" })`, `res.status(201).json({ status: "ok" })`]),
  m(HEALTH, "body", [`{ status: "ok" }`, `{ status: "up" }`]),
  m(HEALTH, "allow", [`.all(notAllowed("GET"))`, `.all(notAllowed("GET, HEAD"))`]),
  m(HEALTH, ".all removed", [`\n    .all(notAllowed("GET"));`, `;`]),
  m(HEALTH, "option", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ caseSensitive: true })`]),
  m(HEALTH, "option", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ strict: true })`]),
  m(ALLOWED, "header", [`res.set("allow", allow);`, `res.set("allow", "GET");`]),
  m(ALLOWED, "status", [`res.status(405)`, `res.status(404)`]),
  m(ALLOWED, "code", [`"METHOD_NOT_ALLOWED"`, `"NOT_ALLOWED"`]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

function parses(text) {
  const dir = mkdtempSync(join(tmpdir(), "mutant-parse-"));
  try {
    writeFileSync(join(dir, "m.mjs"), stripTypeScriptTypes(text));
    return spawnSync(process.execPath, ["--check", join(dir, "m.mjs")]).status === 0;
  } catch {
    return false;
  } finally {
    rmSync(dir, { recursive: true, force: true });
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
    const [from, to] = mutant.show ?? mutant.edits[0];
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
  if (!parses(text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
