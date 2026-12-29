// file: examples/5.1/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.1.12): what the generator of mutate.mjs
// cannot invent. In api-express: withContext replaced by a plain next(), the close
// listener left unbound, createServer called without the app, each of the four options
// not passed, and the router's strict and caseSensitive switches (Lab A's two
// survivors). In server/: the createServer option of start-app.mts (ignored, not
// awaited, each field of the options object not forwarded or swapped) and the
// request-id and 404 rules of the Part 04 server, which the suite's four new cases
// also run. Each has a class and one or more exact text edits; an edit whose text is
// not in the file exactly once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CONTEXT = "api-express/src/middleware/request-context.mts";
const LOG = "api-express/src/middleware/access-log.mts";
const SERVER = "api-express/src/http-server.mts";
const ROUTER = "api-express/src/orders/router.mts";
const START = "server/src/app/start-app.mts";
const BASE = "server/src/http/http-server.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // request-context.mts
  m(CONTEXT, "context", [`withContext({ requestId, tenantId }, () => next());`,
    `next();`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,65}$/;`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,63}$/;`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{0,64}$/;`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /[\\w.-]{1,64}$/;`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,64}/;`]),
  m(CONTEXT, "context", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.]{1,64}$/;`]),
  // access-log.mts
  m(LOG, "access log", [`res.on("close", bindContext(() => {`, `res.on("close", (() => {`]),
  m(LOG, "access log", [`res.on("close", bindContext(() => {`, `res.on("finish", bindContext(() => {`]),
  m(LOG, "access log", [`logger.child({ tenantId: requireContext().tenantId })`, `logger`]),
  m(LOG, "access log", [`req.route?.path`, `req.path`]),
  // http-server.mts of api-express
  m(SERVER, "server", [`    createExpressApp(options),\n  );`, `  );`]),
  m(SERVER, "server", [`      headersTimeout: options.headersTimeout ?? 60_000,\n`, ``]),
  m(SERVER, "server", [`      requestTimeout: options.requestTimeout ?? 300_000,\n`, ``]),
  m(SERVER, "server", [`      keepAliveTimeout: options.keepAliveTimeout ?? 5_000,\n`, ``]),
  m(SERVER, "server", [`      connectionsCheckingInterval: options.checkIntervalMs ?? 30_000,\n`, ``]),
  m(SERVER, "server", [`headersTimeout: options.headersTimeout ?? 60_000`,
    `headersTimeout: options.requestTimeout ?? 60_000`]),
  m(SERVER, "server", [`keepAliveTimeout: options.keepAliveTimeout ?? 5_000`,
    `keepAliveTimeout: options.checkIntervalMs ?? 5_000`]),
  // router.mts: Lab A's two survivors
  m(ROUTER, "strict", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ strict: false, caseSensitive: true })`]),
  m(ROUTER, "strict", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router({ strict: true, caseSensitive: false })`]),
  m(ROUTER, "strict", [`express.Router({ strict: true, caseSensitive: true })`,
    `express.Router()`]),
  // start-app.mts: the createServer option
  m(START, "createServer", [`await (options.createServer ?? createOrderServer)({`,
    `await createOrderServer({`]),
  m(START, "createServer", [`await (options.createServer ?? createOrderServer)({`,
    `(options.createServer ?? createOrderServer)({`]),
  m(START, "createServer", [`    store,\n    exportLines:`, `    exportLines:`]),
  m(START, "createServer", [`    exportLines: () => createReadStream(path.join(app.DATA_DIR, LOG_NAME)),\n    logger: log,`,
    `    logger: log,`]),
  m(START, "createServer", [`    logger: log,\n    bodyLimit:`, `    bodyLimit:`]),
  m(START, "createServer", [`    bodyLimit: app.BODY_LIMIT_BYTES,\n`, ``]),
  m(START, "createServer", [`    headersTimeout: app.HEADERS_TIMEOUT_MS,\n`, ``]),
  m(START, "createServer", [`    requestTimeout: app.REQUEST_TIMEOUT_MS,\n`, ``]),
  m(START, "createServer", [`    keepAliveTimeout: app.KEEP_ALIVE_TIMEOUT_MS,\n`, ``]),
  m(START, "createServer", [`    checkIntervalMs: app.CHECK_INTERVAL_MS,\n`, ``]),
  m(START, "createServer", [`headersTimeout: app.HEADERS_TIMEOUT_MS,\n    requestTimeout: app.REQUEST_TIMEOUT_MS,`,
    `headersTimeout: app.REQUEST_TIMEOUT_MS,\n    requestTimeout: app.HEADERS_TIMEOUT_MS,`]),
  m(START, "createServer", [`keepAliveTimeout: app.KEEP_ALIVE_TIMEOUT_MS,\n    checkIntervalMs: app.CHECK_INTERVAL_MS,`,
    `keepAliveTimeout: app.CHECK_INTERVAL_MS,\n    checkIntervalMs: app.KEEP_ALIVE_TIMEOUT_MS,`]),
  // the Part 04 server: the rules of the suite's new cases
  m(BASE, "request id", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,65}$/;`]),
  m(BASE, "request id", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,63}$/;`]),
  m(BASE, "request id", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{0,64}$/;`]),
  m(BASE, "request id", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /[\\w.-]{1,64}$/;`]),
  m(BASE, "request id", [`const SAFE_ID = /^[\\w.-]{1,64}$/;`, `const SAFE_ID = /^[\\w.-]{1,64}/;`]),
  m(BASE, "request id", [`safe(req.headers["x-request-id"]) ?? randomUUID()`,
    `safe(req.headers["x-request-id"]) ?? "fixed-id"`]),
  m(BASE, "request id", [`      res.setHeader("x-request-id", requestId);\n`, ``]),
  m(BASE, "not found", [`    send(res, 404, { error: { code: "NOT_FOUND" } });\n  }\n\n  return http.createServer(`,
    `    send(res, 400, { error: { code: "NOT_FOUND" } });\n  }\n\n  return http.createServer(`]),
  m(BASE, "not found", [`if (pathname === "/health") {`,
    `if (pathname.toLowerCase() === "/health") {`]),
  m(BASE, "not found", [`if (pathname.startsWith("/orders/")) {`,
    `if (pathname.toLowerCase().startsWith("/orders/")) {`]),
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
