// file: examples/5.2/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.2.11): the structural changes and the
// codes and messages the generator of mutate.mjs does not touch (a layer removed or
// moved, a validation place skipped, a type string changed), and the same facts in the
// Part 04 server, which the shared suite also runs. Each has a class and one or more exact text edits; an edit whose text is not
// in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// Since Lab B (Section 5.2.12) the ROUTER and APP edits no longer find their text in the
// live tree (lab-b-manual-mutants.mjs is the successor): the list reproduces only from a
// `git archive` of the Lab A commit.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROUTER = "api-express/src/orders/router.mts";
const APP = "api-express/src/app.mts";
const HANDLER = "api-express/src/errors/error-handler.mts";
const KNOWN = "api-express/src/errors/known-errors.mts";
const VALIDATE = "api-express/src/validation/validate.mts";
const ISSUES = "api-express/src/validation/issues.mts";
const SCHEMAS = "api-express/src/orders/schemas.mts";
const GUARD = "api-express/src/middleware/declared-length.mts";
const FIXTURE = "api-contract/store-fixture.mts";
const BASE = "server/src/http/http-server.mts";
const BODY = "server/src/http/body.mts";
const MAPPER = "server/src/http/error-handler.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // router.mts: the layers of the POST, the validation of the GET, the list
  m(ROUTER, "layer removed", [`      declaredLength(bodyLimit),\n`, ``]),
  { ...m(ROUTER, "layer order", [`      declaredLength(bodyLimit),\n      express.json({ limit: bodyLimit }),\n`,
    `      express.json({ limit: bodyLimit }),\n      declaredLength(bodyLimit),\n`]),
    show: ["declaredLength before express.json", "declaredLength after express.json"] },
  m(ROUTER, "layer removed", [`      validate({ body: orderBody }, { body: "INVALID_ORDER" }),\n`, ``]),
  m(ROUTER, "layer removed", [`.get(validate({ query: listQuery }), async (req, res) => {`,
    `.get(async (req, res) => {`]),
  m(ROUTER, "code", [`{ body: "INVALID_ORDER" }`, `{}`]),
  m(ROUTER, "allow", [`.all(notAllowed("GET, POST"))`, `.all(notAllowed("POST"))`]),
  m(ROUTER, "allow", [`.all(notAllowed("GET, POST"))`, `.all(notAllowed("GET"))`]),
  m(ROUTER, ".all removed", [`    )\n    .all(notAllowed("GET, POST"));`, `    );`]),
  m(ROUTER, "position", [`    byRef.set(ref, { position, order: parsed.value });`,
    `    if (!byRef.has(ref)) byRef.set(ref, { position, order: parsed.value });`]),
  m(ROUTER, "position", [`const position = byRef.get(ref)?.position ?? byRef.size + 1;`,
    `const position = byRef.size + 1;`]),
  m(ROUTER, "page", [`pageAt(rest, 1, limit)`, `pageAt(rest, 1, 20)`]),
  m(ROUTER, "page", [`const after = cursor?.createdAtMs;`, `const after = undefined;`]),
  m(ROUTER, "cursor", [`id: last.order.ref })`, `id: "x" })`]),
  m(ROUTER, "cursor", [`createdAtMs: last.position,`, `createdAtMs: last.position + 1,`]),
  m(ROUTER, "location", [`encodeURIComponent(order.ref)`, `order.ref`]),
  // app.mts: the error layer
  m(APP, "layer removed", [`  app.use(errorHandler(logger));\n`, ``]),
  { ...m(APP, "layer order", [`  app.use(ordersRouter(options));\n  app.use(notFound);\n  app.use(errorHandler(logger));\n`,
    `  app.use(errorHandler(logger));\n  app.use(ordersRouter(options));\n  app.use(notFound);\n`]),
    show: ["errorHandler after the router", "errorHandler before the router"] },
  { ...m(APP, "layer order", [`  app.use(notFound);\n  app.use(errorHandler(logger));\n`,
    `  app.use(errorHandler(logger));\n  app.use(notFound);\n`]),
    show: ["errorHandler after notFound", "errorHandler before notFound"] },
  m(APP, "logger", [`app.use(errorHandler(logger));`, `app.use(errorHandler(silentLogger));`]),
  // error-handler.mts and known-errors.mts
  m(HANDLER, "arity", [`(error: unknown, _req, res, _next) =>`, `(error: unknown, _req, res) =>`]),
  m(HANDLER, "fallback", [`?? "unknown"`, `?? "x"`]),
  m(HANDLER, "child", [`logger.child({ tenantId })`, `logger`]),
  m(HANDLER, "adapter", [`handleError(res, toKnownError(error),`, `handleError(res, error,`]),
  m(KNOWN, "passthrough", [`error instanceof HttpError || typeof error`, `typeof error`]),
  m(KNOWN, "type", [`"entity.too.large"`, `"entity.too.larg"`]),
  m(KNOWN, "type", [`"entity.parse.failed"`, `"entity.parse.fail"`]),
  m(KNOWN, "code", [`"BODY_TOO_LARGE"`, `"BODY_LARGE"`]),
  m(KNOWN, "code", [`"BAD_JSON"`, `"BAD_JSN"`]),
  m(KNOWN, "code", [`"BAD_REQUEST"`, `"BAD_REQ"`]),
  m(KNOWN, "message", [`"the body is not JSON"`, `"not JSON"`]),
  m(KNOWN, "message", [`\`body over \${limit} bytes\``, `"body over the limit"`]),
  m(KNOWN, "message", [`"the request cannot be read"`, `"bad request"`]),
  // validate.mts, issues.mts, schemas.mts, declared-length.mts
  m(VALIDATE, "order", [`["params", "query", "body"] as const`, `["body", "query", "params"] as const`]),
  m(VALIDATE, "order", [`["params", "query", "body"] as const`, `["query", "params", "body"] as const`]),
  m(VALIDATE, "replace", [`        Object.defineProperty(req, "query", {
          value: result.data,
          configurable: true,
          enumerable: true,
        });`, `        (req as { query: unknown }).query = result.data;`]),
  m(VALIDATE, "replace", [`        Object.defineProperty(req, "query", {
          value: result.data,
          configurable: true,
          enumerable: true,
        });`, ``]),
  m(VALIDATE, "replace", [`        req[where] = result.data as never; // params and body are plain properties`,
    ``]),
  m(VALIDATE, "next", [`    next();\n  };\n}`, `  };\n}`]),
  m(VALIDATE, "code", [`"INVALID_PARAMS"`, `"INVALID_PARAM"`]),
  m(VALIDATE, "code", [`"INVALID_QUERY"`, `"INVALID_QUERIES"`]),
  m(VALIDATE, "code", [`"INVALID_BODY"`, `"INVALID_BODIES"`]),
  m(VALIDATE, "code", [`codes[where] ?? DEFAULT_CODES[where]`, `DEFAULT_CODES[where]`]),
  m(ISSUES, "joiner", [`.join("; ")`, `.join(", ")`]),
  m(ISSUES, "path", [`path.map(String).join(".")`, `path.map(String).join("/")`]),
  m(SCHEMAS, "regex", [`/^\\d{1,3}$/`, `/^\\d{1,2}$/`]),
  m(SCHEMAS, "regex", [`/^\\d{1,3}$/`, `/^\\d{1,4}$/`]),
  m(SCHEMAS, "regex", [`/^\\d{1,3}$/`, `/^\\d{0,3}$/`]),
  m(SCHEMAS, "regex", [`/^\\d{1,3}$/`, `/^\\d{1,3}/`]),
  m(SCHEMAS, "transform", [`    .transform(Number).pipe(`, `    .pipe(`]),
  m(SCHEMAS, "default", [`.max(100)).default(20)`, `.max(100))`]),
  m(SCHEMAS, "cursor", [`    ctx.issues.push({ code: "custom", message: error.message, input: text });\n`, ``]),
  m(SCHEMAS, "cursor", [`cursor: cursor.optional(),`, `cursor: z.string().optional(),`]),
  m(GUARD, "header", [`req.headers["content-length"]`, `req.headers["content-type"]`]),
  m(GUARD, "message", [`\`body over \${limit} bytes\``, `"body over the limit"`]),
  // the fixture
  m(FIXTURE, "scenario", [`scenario === "failing-export"`, `scenario === "failing-exports"`]),
  m(FIXTURE, "scenario", [`scenario === "failing-put"`, `scenario === "failing-puts"`]),
  m(FIXTURE, "scenario", [`scenario === "small-limit"`, `scenario === "small-limits"`]),
  // the Part 04 server: the same facts, found by the suite
  m(MAPPER, "mapping", [`  if (error instanceof URIError) return shape(400, "BAD_URL", "bad %-escape", true);\n`, ``]),
  m(MAPPER, "mapping", [`return status < 500 ? { ...mapped, message } : mapped;`, `return { ...mapped, message };`]),
  m(MAPPER, "headers sent", [`  if (res.headersSent) return void res.destroy(); // too late for a status line\n`, ``]),
  m(MAPPER, "connection", [`  if (mapped.status === 413) headers["connection"] = "close"; // an unread body\n`, ``]),
  m(BODY, "declared length", [`if (declared > limit) {`, `if (false) {`]),
  m(BODY, "code", [`"BAD_JSON"`, `"BAD_JSN"`]),
  m(BODY, "status", [`throw new HttpError(413, "BODY_TOO_LARGE", \`body over \${limit} bytes\`);\n  }\n  const chunks`,
    `throw new HttpError(400, "BODY_TOO_LARGE", \`body over \${limit} bytes\`);\n  }\n  const chunks`]),
  m(BASE, "export", [`return pipeline(exportLines(), res); // a client`, `pipeline(exportLines(), res); // a client`]),
  m(BASE, "route", [`route(req, res).catch((error: unknown) => handleError(res, error, log));`,
    `route(req, res).catch(() => {});`]),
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
