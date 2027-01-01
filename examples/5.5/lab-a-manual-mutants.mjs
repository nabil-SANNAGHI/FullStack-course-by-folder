// file: examples/5.5/lab-a-manual-mutants.mjs
// NOTE (Section 5.5.12): after Lab B the live tree is Lab B's, so this no longer
// reproduces the saved Lab A output; those files are the record of the Lab A tree.
// The hand-written mutants of Lab A (Section 5.5.11), copied from
// examples/5.4/lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does
// not make, because they touch a binding, a decorator, a token table, an error class or
// a header. Each has a class and one or more exact text edits; an edit whose text is
// not in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.5.11).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const GUARD = `${S}auth/bearer.guard.mts`;
const STUB = `${S}auth/stub-session.mts`;
const META = `${S}auth/metadata.mts`;
const PRINCIPAL = `${S}auth/principal.decorator.mts`;
const PIPE = `${S}pipeline/contract-pipe.mts`;
const LOGGING = `${S}pipeline/logging.interceptor.mts`;
const TIMEOUT = `${S}pipeline/timeout.interceptor.mts`;
const KNOWN = `${S}pipeline/known-error.mts`;
const FILTER = `${S}pipeline/app-exception.filter.mts`;
const MODULE = `${S}pipeline/pipeline.module.mts`;
const ORDERS = `${S}orders/orders.controller.mts`;
const HEALTH = `${S}health/health.controller.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const PUBLIC_LOOKUP = "this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)";
const THROW_401 = `throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });`;
const THROW_403 = `throw new ForbiddenException({ error: { code: "FORBIDDEN" } });`;
const TAP = `    return next.handle().pipe(tap(() => {
      const ms = Math.round(performance.now() - started);
      this.logger.info("handled", { handler, ms });
    }));`;
export const MUTANTS = [
  // the guard
  m(GUARD, "public lookup", [PUBLIC_LOOKUP,
    "this.reflector.get<boolean | undefined>(IS_PUBLIC, context.getHandler())"]),
  m(GUARD, "roles lookup", [`getAllAndOverride(Roles, where)`,
    `get(Roles, context.getHandler())`]),
  m(GUARD, "target order", [`[context.getHandler(), context.getClass()]`,
    `[context.getClass(), context.getHandler()]`]),
  m(GUARD, "targets", [`[context.getHandler(), context.getClass()]`,
    `[context.getHandler()]`]),
  m(GUARD, "status swapped", [THROW_401, THROW_401.replace("Unauthorized", "Forbidden")],
    [THROW_403, THROW_403.replace("Forbidden", "Unauthorized")]),
  m(GUARD, "code", [`"UNAUTHENTICATED"`, `"UNAUTHORISED"`]),
  m(GUARD, "code", [`"FORBIDDEN"`, `"DENIED"`]),
  m(GUARD, "scheme", [`const PREFIX = "Bearer ";`, `const PREFIX = "Bearer";`]),
  m(GUARD, "scheme", [`const PREFIX = "Bearer ";`, `const PREFIX = "bearer ";`]),
  m(GUARD, "scheme check", [`header.startsWith(PREFIX) ? header.slice(PREFIX.length) : ""`,
    `header.slice(PREFIX.length)`]),
  m(GUARD, "default header", [`request.headers.authorization ?? ""`,
    `request.headers.authorization ?? "Bearer tok-ana"`]),
  m(GUARD, "default header", [`request.headers.authorization ?? ""`,
    `request.headers.authorization`]),
  m(GUARD, "lookup", [`STUB_TOKENS.get(token);`,
    `STUB_TOKENS.get(token) ?? STUB_TOKENS.get("tok-bo");`]),
  m(GUARD, "role check", [`!roles.includes(session.role)`, `!roles.includes("staff")`]),
  // the token table and the marks
  m(STUB, "roles swapped", [`["tok-ana", { tenantId: "t-acme", role: "staff" }],`,
    `["tok-ana", { tenantId: "t-acme", role: "shopper" }],`],
    [`["tok-bo", { tenantId: "t-acme", role: "shopper" }],`,
      `["tok-bo", { tenantId: "t-acme", role: "staff" }],`]),
  m(STUB, "tenant", [`["tok-ana", { tenantId: "t-acme"`, `["tok-ana", { tenantId: "t-x"`]),
  m(STUB, "tenant", [`["tok-bo", { tenantId: "t-acme"`, `["tok-bo", { tenantId: "t-x"`]),
  m(STUB, "token removed", [`  ["tok-bo", { tenantId: "t-acme", role: "shopper" }],\n`, ``]),
  m(META, "public value", [`SetMetadata(IS_PUBLIC, true)`, `SetMetadata(IS_PUBLIC, false)`]),
  m(META, "metadata key", [`IS_PUBLIC = "isPublic"`, `IS_PUBLIC = "isPublicX"`]),
  m(PRINCIPAL, "session", [`.getRequest<GuardedRequest>().principal`,
    `.getRequest<GuardedRequest>().principal?.tenantId as never`]),
  // the pipe
  m(PIPE, "codes swapped", [`body: coded("INVALID_ORDER"),`, `body: coded("INVALID_QUERY"),`],
    [`query: coded("INVALID_QUERY"),`, `query: coded("INVALID_ORDER"),`]),
  m(PIPE, "code", [`coded("INVALID_ORDER")`, `coded("INVALID_ORDERX")`]),
  m(PIPE, "code", [`coded("INVALID_QUERY")`, `coded("INVALID_QUERYX")`]),
  m(PIPE, "code", [`coded("INVALID_PARAM")`, `coded("INVALID_PARAMX")`]),
  m(PIPE, "place removed", [`    param: coded("INVALID_PARAM"),\n`, ``]),
  m(PIPE, "place removed", [`    body: coded("INVALID_ORDER"),\n`, ``]),
  m(PIPE, "pass through", [`pipe === undefined ? value : pipe.transform(value, metadata)`,
    `pipe!.transform(value, metadata)`]),
  m(PIPE, "pass through", [`pipe === undefined ? value : pipe.transform(value, metadata)`,
    `value`]),
  m(PIPE, "place", [`this.byPlace[metadata.type]`, `this.byPlace["body"]`]),
  m(PIPE, "factory", [`.join("; ")`, `.join(", ")`]),
  m(PIPE, "factory", [`issues.map((issue) => issue.message)`,
    `issues.slice(0, 1).map((issue) => issue.message)`]),
  m(PIPE, "factory", [`{ error: { code, message: issues`, `{ error: { code, text: issues`]),
  // the interceptors
  m(LOGGING, "handler name", [`\`${"$"}{context.getClass().name}.${"$"}{context.getHandler().name}\``,
    `context.getHandler().name`]),
  m(LOGGING, "message", [`"handled"`, `"handledX"`]),
  m(LOGGING, "tap removed", [TAP, `    return next.handle();`]),
  m(LOGGING, "level", [`this.logger.info(`, `this.logger.debug(`]),
  m(LOGGING, "fields", [`{ handler, ms }`, `{ handler }`]),
  m(LOGGING, "rounding", [`Math.round(performance.now() - started)`,
    `performance.now() - started`]),
  m(TIMEOUT, "code", [`code: "TIMEOUT"`, `code: "TIMEOUTX"`]),
  m(TIMEOUT, "status", [`ServiceUnavailableException(`, `GatewayTimeoutException(`],
    [`import { Inject, Injectable, ServiceUnavailableException }`,
      `import { GatewayTimeoutException, Inject, Injectable }`]),
  m(TIMEOUT, "rethrow", [`error instanceof TimeoutError`, `true`]),
  m(TIMEOUT, "deadline", [`timeout(this.ms)`, `timeout(this.ms + 1)`]),
  m(TIMEOUT, "deadline removed", [`      timeout(this.ms),\n`, ``]),
  // the error mapping and the filter
  m(KNOWN, "plain error", [`if (!(exception instanceof HttpException)) return toKnownError(exception);`,
    `if (!(exception instanceof HttpException)) return exception;`]),
  m(KNOWN, "uri error", [`  if (exception.cause instanceof URIError) return exception.cause;\n`, ``]),
  m(KNOWN, "cause", [`  if (exception.cause !== undefined) {
    const known = toKnownError(exception.cause);
    if (known instanceof HttpError) return known;
  }
`, ``]),
  m(KNOWN, "coded body", [`    return new HttpError(status, body.error.code, body.error.message ?? text);`,
    `    return new HttpError(status, "BAD_REQUEST", text);`]),
  m(KNOWN, "message", [`body.error.message ?? text`, `text`]),
  m(KNOWN, "default code", [`status === 404 ? "NOT_FOUND" : "BAD_REQUEST"`,
    `status === 404 ? "BAD_REQUEST" : "NOT_FOUND"`]),
  m(KNOWN, "default code", [`"BAD_REQUEST", text);\n}`, `"BAD_REQUESTX", text);\n}`]),
  m(KNOWN, "status text", [`STATUS_CODES[status] ?? ""`, `""`]),
  m(FILTER, "allow header", [`    if (exception instanceof MethodNotAllowed) response.set("allow", exception.allow);\n`, ``]),
  m(FILTER, "allow header", [`response.set("allow", exception.allow)`, `response.set("allow", "GET, POST")`]),
  m(FILTER, "mapping", [`toKnownNestError(exception)`, `exception`]),
  m(FILTER, "tenant", [`this.logger.child({ tenantId })`, `this.logger`]),
  m(FILTER, "tenant", [`?? "unknown"`, `?? "nobody"`]),
  // the module list
  m(MODULE, "binding removed", [`    { provide: APP_GUARD, useExisting: BearerGuard },\n`, ``]),
  m(MODULE, "binding removed", [`    { provide: APP_PIPE, useClass: ContractPipe },\n`, ``]),
  m(MODULE, "binding removed", [`    { provide: APP_FILTER, useClass: AppExceptionFilter },\n`, ``]),
  m(MODULE, "binding removed", [`    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },\n`, ``]),
  m(MODULE, "binding removed", [`    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },\n`, ``]),
  m(MODULE, "interceptors swapped",
    [`    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },`,
    `    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },`]),
  m(MODULE, "guard binding", [`useExisting: BearerGuard`, `useClass: BearerGuard`]),
  m(MODULE, "provider removed", [`    BearerGuard,\n`, ``]),
  m(MODULE, "provider removed", [`    { provide: HANDLER_TIMEOUT_MS, useValue: 10_000 },\n`, ``]),
  // the controllers
  m(ORDERS, "roles removed", [`  @Roles(["staff"])\n  exportAll`, `  exportAll`]),
  m(ORDERS, "roles", [`  @Roles(["staff"])\n  exportAll`, `  @Roles(["shopper"])\n  exportAll`]),
  m(ORDERS, "schema removed", [`@Body({ schema: orderBody })`, `@Body()`]),
  m(ORDERS, "schema removed", [`@Query({ schema: listQuery })`, `@Query()`]),
  m(HEALTH, "public removed", [`@Public()\n`, ``]),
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
