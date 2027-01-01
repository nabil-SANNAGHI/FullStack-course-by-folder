// file: examples/5.3/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.3.12): the changes the generator of
// mutate.mjs does not make, because they touch a `global` flag, an `exports` or
// `providers` list, a decorator argument, a lifecycle hook, a host option or the entry
// point. Each has a class and one or more exact text edits; an edit whose text is not in
// the file exactly once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const CORE = "api-nest/src/core/core.module.mts";
const STORE = "api-nest/src/store/store.module.mts";
const ORDERS = "api-nest/src/orders/orders.module.mts";
const APP = "api-nest/src/app.module.mts";
const CONTROLLER = "api-nest/src/health/health.controller.mts";
const HEALTH = "api-nest/src/health/health.module.mts";
const STARTUP = "api-nest/src/startup/startup-log.service.mts";
const HOST = "api-nest/src/nest-host.mts";
const BIN = "api-nest/bin/serve-nest.mts";
const SCOPES = "api-nest/test/scopes.test.mts";
// Files Lab B did not change: the Lab A survivors that live there are tried again, to
// see whether a test added here kills them.
const TOKENS = "api-nest/src/tokens.mts";
const PARSER = "api-nest/src/orders/order-parser.mts";
const SERVICE = "api-nest/src/orders/orders.service.mts";
const BUILD = "api-nest/tsconfig.build.json";
const m = (file, cls, ...edits) => ({ file, cls, edits });

export const MUTANTS = [
  // CoreModule.forRoot
  m(CORE, "global", [`      global: true,\n`, ``]),
  m(CORE, "environment", [`loadConfig(env)`, `loadConfig({})`]),
  m(CORE, "token", [`{ provide: CONFIG, useFactory`, `{ provide: LOGGER, useFactory`]),
  m(CORE, "exports", [`exports: [CONFIG, LOGGER]`, `exports: [CONFIG]`]),
  m(CORE, "exports", [`exports: [CONFIG, LOGGER]`, `exports: [LOGGER]`]),
  m(CORE, "inject", [`              inject: [CONFIG],\n`, ``]),
  m(CORE, "level", [`level: config.LOG_LEVEL`, `level: "info"`]),
  m(CORE, "child", [`                  .child({ app: "api-nest" }),`, `,`]),
  m(CORE, "field", [`.child({ app: "api-nest" }),`, `.child({ app: "api" }),`]),
  m(CORE, "child", [`useValue: logger.child({ app: "api-nest" })`, `useValue: logger`]),
  m(CORE, "field", [`useValue: logger.child({ app: "api-nest" })`,
    `useValue: logger.child({ app: "api" })`]),
  m(CORE, "default sink", [`sink: stdoutSink()`, `sink: () => {}`]),
  // StoreModule.forRoot
  m(STORE, "global", [`global: true, providers`, `providers`]),
  m(STORE, "exports", [`exports: [ORDER_STORE]`, `exports: []`]),
  m(STORE, "owner", [`            StoreCloser,\n`, ``]),
  m(STORE, "borrowed close", [`useValue: store }];`, `useValue: store }, StoreCloser];`]),
  m(STORE, "inject", [`              inject: [CONFIG],\n`, ``]),
  m(STORE, "directory", [`openOrderStore(config.DATA_DIR)`, `openOrderStore(".dev-orders")`]),
  m(STORE, "decorator", [`@Injectable()\nclass StoreCloser`, `class StoreCloser`]),
  m(STORE, "token", [`@Inject(ORDER_STORE) store: OrderStore`, `@Inject(CONFIG) store: OrderStore`]),
  m(STORE, "hook", [`  async onModuleDestroy(): Promise<void> {\n    await this.store.close();\n  }\n`,
    `  async onModuleDestroy(): Promise<void> {}\n`]),
  m(STORE, "hook name", [`async onModuleDestroy()`, `async onModuleInit()`]),
  m(STORE, "hang", [`useFactory: async (config: Config) => openOrderStore(config.DATA_DIR),`,
    `useFactory: async (config: Config) => {\n                await new Promise(() => setInterval(() => {}, 1000));\n                return openOrderStore(config.DATA_DIR);\n              },`]),
  // OrdersModule
  m(ORDERS, "providers", [`providers: [OrderParser, OrdersService]`, `providers: [OrdersService]`]),
  m(ORDERS, "exports", [`exports: [OrdersService]`, `exports: []`]),
  // HealthController and HealthModule
  m(CONTROLLER, "body", [`{ status: "ok" }`, `{ status: "up" }`]),
  m(CONTROLLER, "route", [`@Controller("health")`, `@Controller("healthz")`]),
  m(CONTROLLER, "route", [`@Controller("health")`, `@Controller()`]),
  m(CONTROLLER, "method", [`  @Get()\n`, `  @Get("x")\n`]),
  m(HEALTH, "controllers", [`controllers: [HealthController]`, `controllers: []`]),
  // StartupLog
  m(STARTUP, "hook", [`    this.logger.info("api-nest ready");\n`, ``]),
  m(STARTUP, "hook", [`    this.logger.info("api-nest stopped", { signal: signal ?? null });\n`, ``]),
  m(STARTUP, "hook name", [`onApplicationBootstrap(): void {`, `onModuleInit(): void {`]),
  m(STARTUP, "hook name", [`onApplicationShutdown(signal`, `onModuleDestroy(signal`]),
  m(STARTUP, "message", [`"api-nest ready"`, `"api-nest readyX"`]),
  m(STARTUP, "signal", [`{ signal: signal ?? null }`, `{ signal }`]),
  m(STARTUP, "decorator", [`@Injectable()\n`, ``]),
  // AppModule.register
  m(APP, "imports", [`        CoreModule.forRoot({ env, logger }),\n`, ``]),
  m(APP, "imports", [`        StoreModule.forRoot({ store }),\n`, ``]),
  m(APP, "imports", [`        OrdersModule,\n`, ``]),
  m(APP, "imports", [`        HealthModule,\n`, ``]),
  m(APP, "providers", [`providers: [StartupLog]`, `providers: []`]),
  m(APP, "options", [`CoreModule.forRoot({ env, logger })`, `CoreModule.forRoot({ env })`]),
  m(APP, "options", [`StoreModule.forRoot({ store })`, `StoreModule.forRoot()`]),
  // createNestHost
  m(HOST, "timeout", [`      if (headersTimeout !== undefined) server.headersTimeout = headersTimeout;\n`, ``]),
  m(HOST, "timeout", [`      if (requestTimeout !== undefined) server.requestTimeout = requestTimeout;\n`, ``]),
  m(HOST, "timeout", [`      if (keepAliveTimeout !== undefined) server.keepAliveTimeout = keepAliveTimeout;\n`, ``]),
  m(HOST, "init", [`      await created.init();\n`, ``]),
  m(HOST, "option", [`abortOnError: false`, `abortOnError: true`]),
  m(HOST, "option", [`logger: false`, `logger: true`]),
  m(HOST, "close", [`      await open?.close();\n`, ``]),
  m(HOST, "idempotent", [`      app = undefined;\n`, ``]),
  m(HOST, "remember", [`      app = created;\n`, ``]),
  m(HOST, "options", [`AppModule.register({ env, logger, store })`, `AppModule.register({ env, logger })`]),
  m(HOST, "options", [`AppModule.register({ env, logger, store })`, `AppModule.register({ env, store })`]),
  m(HOST, "hang", [`      await created.init();\n`,
    `      await new Promise(() => setInterval(() => {}, 1000));\n`]),
  // serve-nest.mts
  m(BIN, "extra step", [`  extraSteps: [{ name: "nest", run: () => host.close() }],\n`, ``]),
  m(BIN, "extra step", [`run: () => host.close()`, `run: () => {}`]),
  m(BIN, "signals", [`  signals: true,\n`, `  signals: false,\n`]),
  m(BIN, "server", [`  createServer: host.createServer,\n`, ``]),
  m(BIN, "exit code", [`process.exit(EXIT_CONFIG)`, `process.exit(1)`]),
  m(BIN, "flags", [`if (values.dir !== undefined) env["DATA_DIR"] = values.dir;`, ``]),
  m(BIN, "flags", [`if (values.port !== undefined) env["PORT"] = values.port;`, ``]),
  m(BIN, "handlers", [`installProcessHandlers({ log: crashLog });`, ``]),
  m(BIN, "error stream", [`writeSync(2, `, `writeSync(1, `]),
  // the scope tests' own providers
  m(SCOPES, "scope", [`@Injectable({ scope: Scope.REQUEST })`, `@Injectable()`]),
  m(SCOPES, "scope", [`@Injectable({ scope: Scope.TRANSIENT })`, `@Injectable()`]),
  // the Lab A survivors, in files that did not change
  m(TOKENS, "token name (Lab A)", [`Symbol("CONFIG")`, `Symbol("CONFIGX")`]),
  m(TOKENS, "token name (Lab A)", [`Symbol("LOGGER")`, `Symbol("LOGGERX")`]),
  m(SERVICE, "field deleted (Lab A)", [`  readonly store: OrderStore;\n`, ``]),
  m(SERVICE, "field deleted (Lab A)", [`  readonly logger: Logger;\n`, ``]),
  m(SERVICE, "field deleted (Lab A)", [`  readonly parser: OrderParser;\n`, ``]),
  m(SERVICE, "decorator (Lab A)", [`@Injectable()\n`, ``]),
  m(PARSER, "decorator (Lab A)", [`@Injectable()\n`, ``]),
  m(BUILD, "build (Lab A)", [`    "sourceMap": true,\n`, ``]),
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
