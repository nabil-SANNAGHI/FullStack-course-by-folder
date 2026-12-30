// file: examples/5.6/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.6.11), copied from
// examples/5.5/lab-a-manual-mutants.mjs (Section 5.5.11): the changes the generator of
// mutate.mjs does not make, because they touch a binding, a decorator, a token table, a
// regular expression, an error class or a configuration key. Each has a class and one
// or more exact text edits; an edit whose text is not in the file exactly once stops
// the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.6.11).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const NAMESPACES = `${S}config/namespaces.mts`;
const CORE = `${S}core/core.module.mts`;
const CONTEXT = `${S}tenant/tenant-context.mts`;
const SETTINGS = `${S}tenant/tenant-settings.mts`;
const GUARD = `${S}tenant/tenant.guard.mts`;
const ORDERS = `${S}tenant/tenant-orders.mts`;
const TENANT_MODULE = `${S}tenant/tenant.module.mts`;
const STUB = `${S}auth/stub-session.mts`;
const ORDERS_MODULE = `${S}orders/orders.module.mts`;
const MODULE = `${S}pipeline/pipeline.module.mts`;
const TIMEOUT = `${S}pipeline/timeout.interceptor.mts`;
const FILTER = `${S}pipeline/app-exception.filter.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
const GET_KEY = '`${this.context.current()}:${ref}`';
const PUT_KEY = '`${this.context.current()}:${order.ref}`';
const PREFIX = 'const prefix = `${this.context.current()}:`;';
const RESOLVE = "    this.context.resolve(tenantId);\n";
const MISMATCH = `    const claimed = request.headers["x-tenant-id"];
    if (claimed !== undefined && claimed !== tenantId) {
      throw new ForbiddenException({ error: { code: "TENANT_MISMATCH" } });
    }
`;
const DISABLED = `    if (!this.settings.has(tenantId)) {
      throw new ForbiddenException({ error: { code: "TENANT_DISABLED" } });
    }
`;
const LAZY = `    const open = this.lines;
    return Readable.from(async function* () {
      // opened here, not above: a line read before anyone iterates would be lost
      for await (const line of createInterface({ input: open() })) {`;
const EAGER = `    const reader = createInterface({ input: this.lines() });
    return Readable.from(async function* () {
      for await (const line of reader) {`;
const PUBLIC = "this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)";
const THROW_401 = 'throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });';
const THROW_MISMATCH = 'throw new ForbiddenException({ error: { code: "TENANT_MISMATCH" } });';
export const MUTANTS = [
  // the tenant's orders: the key prefix
  m(ORDERS, "prefix removed", [`this.store.get(${GET_KEY})`, "this.store.get(ref)"]),
  m(ORDERS, "prefix removed", [`ref: ${PUT_KEY}`, "ref: order.ref"]),
  m(ORDERS, "prefix removed", [PREFIX, 'const prefix = "";']),
  m(ORDERS, "separator dropped", [`this.store.get(${GET_KEY})`,
    "this.store.get(`${this.context.current()}${ref}`)"]),
  m(ORDERS, "separator dropped", [`ref: ${PUT_KEY}`,
    "ref: `${this.context.current()}${order.ref}`"]),
  m(ORDERS, "separator dropped", [PREFIX, "const prefix = this.context.current();"]),
  m(ORDERS, "filter forced", ["row.ref.startsWith(prefix)", "true"]),
  m(ORDERS, "prefix kept on read",
    ["found === undefined ? undefined : { ...found, ref }", "found"]),
  m(ORDERS, "prefix kept on export", ["ref: row.ref.slice(prefix.length)", "ref: row.ref"]),
  m(ORDERS, "list over the shared log",
    ["storeRepository(store, () => this.exportLines())", "storeRepository(store, this.lines)"]),
  m(ORDERS, "eager reader", [LAZY, EAGER]),
  // the context
  m(CONTEXT, "default tenant", ["if (id === undefined) throw new TenantNotResolvedError();",
    'if (id === undefined) return "t-acme";']),
  m(CONTEXT, "write once",
    ['    if (box.id !== undefined) throw new Error("the tenant is already resolved");\n', ""]),
  m(CONTEXT, "box required",
    ['    if (box === undefined) throw new Error("no tenant box: the middleware did not run");\n', ""]),
  m(CONTEXT, "box prefilled", ["{ id: undefined }, fn", '{ id: "t-acme" }, fn']),
  m(CONTEXT, "box shared", ["return this.storage.run({ id: undefined }, fn);",
    "return this.storage.run(this.shared, fn);"],
  ["  readonly storage = new AsyncLocalStorage<Box>();",
    "  readonly storage = new AsyncLocalStorage<Box>();\n  readonly shared: Box = { id: undefined };"]),
  m(CONTEXT, "middleware", ["this.context.run(next);", "next();"]),
  m(CONTEXT, "middleware never calls next",
    ["this.context.run(next);", "this.context.run(() => undefined);"]),
  m(CONTEXT, "peek", ["return this.storage.getStore()?.id;", "return undefined;"]),
  // the guard
  m(GUARD, "header is the tenant", ["const tenantId = request.principal?.tenantId;",
    `const claim = request.headers["x-tenant-id"];
    const tenantId = typeof claim === "string" ? claim : request.principal?.tenantId;`]),
  m(GUARD, "mismatch removed", [MISMATCH, ""]),
  m(GUARD, "registry removed", [DISABLED, ""]),
  m(GUARD, "resolve removed", [RESOLVE, ""]),
  m(GUARD, "resolve after the claim", [RESOLVE + MISMATCH, MISMATCH + RESOLVE]),
  m(GUARD, "public lookup", [PUBLIC,
    "this.reflector.get<boolean | undefined>(IS_PUBLIC, context.getHandler())"]),
  m(GUARD, "public skip removed", [PUBLIC, "false"]),
  m(GUARD, "status swapped", [THROW_MISMATCH,
    THROW_MISMATCH.replace("Forbidden", "Unauthorized")]),
  m(GUARD, "status swapped", [THROW_401, THROW_401.replace("Unauthorized", "Forbidden")]),
  m(GUARD, "code", ['"TENANT_MISMATCH"', '"TENANT_MISMATCHX"']),
  m(GUARD, "code", ['"TENANT_DISABLED"', '"TENANT_DISABLEDX"']),
  m(GUARD, "code", ['"UNAUTHENTICATED"', '"UNAUTHENTICATEDX"']),
  m(GUARD, "header name", ['request.headers["x-tenant-id"]', 'request.headers["x-tenant"]']),
  // the registry and the per-tenant settings
  m(SETTINGS, "own keys only", ["Object.hasOwn(this.known, tenantId)", "tenantId in this.known"]),
  m(SETTINGS, "everyone known", ["Object.hasOwn(this.known, tenantId)", "true"]),
  m(SETTINGS, "tenant value ignored", [": (this.known[id] ?? {})", ": {}"]),
  m(SETTINGS, "current instead of peek", ["const id = this.context.peek();",
    "const id = this.context.current();"]),
  m(SETTINGS, "other tenant", ["this.known[id] ?? {}", 'this.known["t-acme"] ?? {}']),
  m(TIMEOUT, "tenant value ignored", ["this.settings.current().timeoutMs ?? this.ms",
    "this.ms"]),
  m(TIMEOUT, "default ignored", ["this.settings.current().timeoutMs ?? this.ms",
    "this.settings.current().timeoutMs ?? 10_000"]),
  m(TIMEOUT, "code", ['code: "TIMEOUT"', 'code: "TIMEOUTX"']),
  m(TIMEOUT, "deadline removed", ["      timeout(ms),\n", ""]),
  // the filter
  m(FILTER, "tenant constant", ['this.tenant.peek() ?? "unresolved"', '"unresolved"']),
  m(FILTER, "tenant label", ['?? "unresolved"', '?? "unknown"']),
  m(FILTER, "tenant not logged", ["this.logger.child({ tenantId })", "this.logger"]),
  m(FILTER, "current instead of peek", ['this.tenant.peek() ?? "unresolved"',
    "this.tenant.current()"]),
  // the stub table
  m(STUB, "tenant", ['["tok-gus", { tenantId: "t-globex"', '["tok-gus", { tenantId: "t-acme"']),
  m(STUB, "tenant", ['["tok-gus", { tenantId: "t-globex"',
    '["tok-gus", { tenantId: "t-unknown"']),
  m(STUB, "role", ['["tok-gus", { tenantId: "t-globex", role: "staff" }],',
    '["tok-gus", { tenantId: "t-globex", role: "shopper" }],']),
  m(STUB, "token removed", ['  ["tok-gus", { tenantId: "t-globex", role: "staff" }],\n', ""]),
  // configuration
  m(CORE, "skipProcessEnv", ["skipProcessEnv: true", "skipProcessEnv: false"]),
  m(CORE, "ignoreEnvFile", ["ignoreEnvFile: true", "ignoreEnvFile: false"]),
  m(CORE, "isGlobal", ["isGlobal: true,", "isGlobal: false,"]),
  m(CORE, "alias", ['useExisting: getConfigToken("core")',
    'useExisting: getConfigToken("nest")']),
  m(CORE, "load closure", ["load: [...namespaces(env)]", "load: [...namespaces(process.env)]"]),
  m(CORE, "load removed", ["        load: [...namespaces(env)],\n", ""]),
  m(NAMESPACES, "id regex", ["/^[a-z][a-z0-9-]{0,31}$/", "/^[a-z][a-z0-9.-]{0,31}$/"]),
  m(NAMESPACES, "id regex", ["/^[a-z][a-z0-9-]{0,31}$/", "/^[a-z][a-z0-9:-]{0,31}$/"]),
  m(NAMESPACES, "id regex", ["/^[a-z][a-z0-9-]{0,31}$/", "/^[a-z0-9-]{0,31}$/"]),
  m(NAMESPACES, "id regex", ["/^[a-z][a-z0-9-]{0,31}$/", "/^[a-z][a-z0-9-]{0,32}$/"]),
  m(NAMESPACES, "id regex", ["/^[a-z][a-z0-9-]{0,31}$/", "/^[a-z][a-z0-9-]{0,31}/"]),
  m(NAMESPACES, "frozen", ["return Object.freeze({ handlerTimeoutMs: HANDLER_TIMEOUT_MS });",
    "return { handlerTimeoutMs: HANDLER_TIMEOUT_MS };"]),
  m(NAMESPACES, "frozen", [
    "return Object.freeze(parse(tenantsSchema, readTenants(env[\"TENANTS_JSON\"])));",
    "return parse(tenantsSchema, readTenants(env[\"TENANTS_JSON\"]));"]),
  m(NAMESPACES, "default", ['"t-globex": { timeoutMs: 25_000 }', '"t-globex": { timeoutMs: 26_000 }']),
  m(NAMESPACES, "default", [".default(10_000)", ".default(11_000)"]),
  m(NAMESPACES, "cap", [".max(60_000)", ".max(120_000)"]),
  m(NAMESPACES, "error names", ['i.path.map(String).join(".")', 'i.path.map(String).join("/")']),
  m(NAMESPACES, "digits only", ["z.string().regex(/^\\d+$/)", "z.string()"]),
  m(NAMESPACES, "malformed JSON handler removed", [
    "  try {\n    return JSON.parse(text);\n  } catch {\n    throw new ConfigError([\"TENANTS_JSON\"]);\n  }",
    "  return JSON.parse(text);"]),
  m(NAMESPACES, "malformed JSON names the text", ["new ConfigError([\"TENANTS_JSON\"])",
    "new ConfigError([`TENANTS_JSON: ${text}`])"]),
  m(NAMESPACES, "unknown tenant key accepted", ["settings.partial().strict()",
    "settings.partial()"]),
  m(NAMESPACES, "registry source", ['env["TENANTS_JSON"]', 'process.env["TENANTS_JSON"]']),
  // the wiring
  m(MODULE, "binding removed", ["    { provide: APP_GUARD, useExisting: TenantGuard },\n", ""]),
  m(MODULE, "binding removed", ["    { provide: APP_GUARD, useExisting: BearerGuard },\n", ""]),
  m(MODULE, "guards swapped",
    [`    { provide: APP_GUARD, useExisting: BearerGuard },
    { provide: APP_GUARD, useExisting: TenantGuard },`,
    `    { provide: APP_GUARD, useExisting: TenantGuard },
    { provide: APP_GUARD, useExisting: BearerGuard },`]),
  m(MODULE, "guard binding", ["useExisting: TenantGuard", "useClass: TenantGuard"]),
  m(MODULE, "timeout source", ["(nest: { readonly handlerTimeoutMs: number }) => nest.handlerTimeoutMs,",
    "() => 10_000,"]),
  m(MODULE, "timeout source", ['inject: [getConfigToken("nest")],',
    'inject: [getConfigToken("core")],']),
  m(MODULE, "provider removed", ["    TenantGuard,\n", ""]),
  m(MODULE, "module removed", ["  imports: [TenantModule],\n", ""]),
  m(TENANT_MODULE, "mount removed", ['    consumer.apply(TenantBox).forRoutes("{*splat}");\n', ""]),
  m(TENANT_MODULE, "mount narrowed", ['forRoutes("{*splat}")', 'forRoutes("orders")']),
  m(TENANT_MODULE, "global removed", ["@Global()\n", ""]),
  m(TENANT_MODULE, "exports removed", ["  exports: [TenantContext, TenantSettings],\n", ""]),
  m(ORDERS_MODULE, "provider removed", ["providers: [OrdersService, TenantOrders],",
    "providers: [OrdersService],"]),
  m(ORDERS_MODULE, "module removed", ["  imports: [TenantModule],\n", ""]),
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
