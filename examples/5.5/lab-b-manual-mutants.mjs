// file: examples/5.5/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.5.12), copied from lab-a-manual-mutants.mjs:
// the changes the generator of mutate.mjs does not make, because they touch a route path,
// a binding, a middleware list, a fallback's place, a header string or a call site. Each has a class
// and one or more exact text edits; an edit whose text is not in the file exactly once
// stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.5.12).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const APP = `${S}app.module.mts`;
const HOST = `${S}nest-host.mts`;
const ORDERS = `${S}orders/orders.controller.mts`;
const HEALTH = `${S}health/health.controller.mts`;
const MODULE = `${S}pipeline/pipeline.module.mts`;
const KNOWN = `${S}pipeline/known-error.mts`;
const SUITE = "api-contract/order-api.suite.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
const ROOT_ALL = `  @All()
  otherOnRoot(): never {
    throw new MethodNotAllowed("GET, POST");
  }

`;
const EXPORT_ALL = `  @All("export")
  otherOnExport(): never {
    throw new MethodNotAllowed("GET");
  }

`;
const REF_ALL = `
  @All(":ref")
  otherOnRef(): never {
    throw new MethodNotAllowed("GET");
  }
`;
const HEALTH_ALL = `
  @All()
  other(): never {
    throw new MethodNotAllowed("GET");
  }
`;
const BODY_ROUTE = `.forRoutes({ path: "orders", method: RequestMethod.POST });`;
export const MUTANTS = [
  // the middleware lists
  m(APP, "path", [`forRoutes("{*splat}")`, `forRoutes("orders")`]),
  m(APP, "path", [`forRoutes("{*splat}")`, `forRoutes("health")`]),
  m(APP, "middleware removed", [`    consumer.apply(requestContext()).forRoutes("{*splat}");\n`, ``]),
  m(APP, "middleware removed", [`declaredLength(this.bodyLimit), express.json(`, `express.json(`]),
  m(APP, "middleware removed", [`.apply(declaredLength(this.bodyLimit), express.json({ limit: this.bodyLimit }))`,
    `.apply(declaredLength(this.bodyLimit))`]),
  m(APP, "middleware order", [`.apply(declaredLength(this.bodyLimit), express.json({ limit: this.bodyLimit }))`,
    `.apply(express.json({ limit: this.bodyLimit }), declaredLength(this.bodyLimit))`]),
  m(APP, "method", [`RequestMethod.POST`, `RequestMethod.GET`]),
  m(APP, "method", [`RequestMethod.POST`, `RequestMethod.ALL`]),
  m(APP, "path", [`path: "orders", method`, `path: "orders/{*splat}", method`]),
  m(APP, "route scope", [BODY_ROUTE, `.forRoutes("{*splat}");`]),
  m(APP, "limit", [`express.json({ limit: this.bodyLimit })`, `express.json({ limit: 1_048_576 })`]),
  m(APP, "limit", [`declaredLength(this.bodyLimit)`, `declaredLength(1_048_576)`]),
  m(APP, "limit", [`useValue: bodyLimit }`, `useValue: 1_048_576 }`]),
  m(APP, "injection", [`constructor(@Inject(BODY_LIMIT) bodyLimit: number)`, `constructor(bodyLimit: number)`]),
  m(APP, "interface", [`export class AppModule implements NestModule {`, `export class AppModule {`]),
  m(APP, "provider removed", [`providers: [StartupLog, { provide: BODY_LIMIT, useValue: bodyLimit }],`,
    `providers: [StartupLog],`]),
  // the host
  m(HOST, "option dropped", [`exportLines, bodyLimit });`, `exportLines });`]),
  m(HOST, "parser", [`bodyParser: false`, `bodyParser: true`]),
  // the 405 fallbacks: removed, moved before the real routes, a wrong Allow
  m(ORDERS, "fallback removed", [ROOT_ALL, ``]),
  m(ORDERS, "fallback removed", [EXPORT_ALL, ``]),
  m(ORDERS, "fallback removed", [REF_ALL, ``]),
  m(ORDERS, "fallback moved before", [ROOT_ALL, ``], [`  @Post()\n`, `${ROOT_ALL}  @Post()\n`]),
  m(ORDERS, "fallback moved before", [EXPORT_ALL, ``],
    [`  // Declared before ":ref"`, `${EXPORT_ALL}  // Declared before ":ref"`]),
  m(ORDERS, "fallback moved before", [REF_ALL, ``], [`  @Get(":ref")\n`, `${REF_ALL.trimStart()}\n  @Get(":ref")\n`]),
  m(ORDERS, "allow", [`MethodNotAllowed("GET, POST")`, `MethodNotAllowed("POST")`]),
  m(ORDERS, "allow", [`otherOnExport(): never {\n    throw new MethodNotAllowed("GET")`,
    `otherOnExport(): never {\n    throw new MethodNotAllowed("HEAD")`]),
  m(ORDERS, "allow", [`otherOnRef(): never {\n    throw new MethodNotAllowed("GET")`,
    `otherOnRef(): never {\n    throw new MethodNotAllowed("GET, HEAD")`]),
  m(HEALTH, "fallback removed", [HEALTH_ALL, ``]),
  m(HEALTH, "fallback moved before", [HEALTH_ALL, ``], [`  @Get()\n`, `${HEALTH_ALL.trimStart()}\n  @Get()\n`]),
  m(HEALTH, "allow", [`MethodNotAllowed("GET")`, `MethodNotAllowed("POST")`]),
  // the module list: the survivor that Lab A deferred to the recording test
  m(MODULE, "interceptors swapped",
    [`    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },`,
    `    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },`]),
  m(MODULE, "guard after interceptors",
    [`    { provide: APP_GUARD, useExisting: BearerGuard },\n`, ``],
    [`    { provide: APP_FILTER,`, `    { provide: APP_GUARD, useExisting: BearerGuard },\n    { provide: APP_FILTER,`]),
  // the code of a bare exception: the call site and the 5xx branch
  m(KNOWN, "default code", [`defaultCode(status), text)`, `"BAD_REQUEST", text)`]),
  m(KNOWN, "default code",
    [`return status >= 500 ? "INTERNAL" : "BAD_REQUEST";`, `return "BAD_REQUEST";`]),
  // the five auth cases of the shared suite
  m(SUITE, "auth case", [`const raw = (url: string, init?: RequestInit) => globalThis.fetch(url, init);`,
    `const raw = (url: string, init?: RequestInit) => fetch(url, init);`]),
  m(SUITE, "auth case", [`{ authorization: "Bearer nope" }]`, `{ authorization: "Bearer tok-ana" }]`]),
  m(SUITE, "auth case", [`headers: { authorization: "Bearer tok-bo" },`, `headers: { authorization: "Bearer tok-ana" },`]),
  m(SUITE, "auth case", [`assert.equal(await codeOf(shopper), "FORBIDDEN");`, `assert.equal(await codeOf(shopper), "UNAUTHENTICATED");`]),
  m(SUITE, "auth case", [`assert.equal((await fetch(`+"`${url}/orders/PO-9`"+`)).status, 404);`, `assert.equal((await fetch(`+"`${url}/orders/PO-9`"+`)).status, 200);`]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. The
// stripped text is NOT run through `node --check`, as 5.2's copy did: it keeps the
// decorators, which V8 rejects, so that second step failed every decorated file (the
// first run of the 5.4 probe skipped 53 of 73 candidates that way). A mutant that parses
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
