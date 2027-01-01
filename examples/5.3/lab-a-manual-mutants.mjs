// file: examples/5.3/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.3.11): the changes the generator of
// mutate.mjs does not make, because they touch a token, a decorator argument, a module
// list or the build configuration (a provider removed, a token swapped, an `exports`
// entry cut, `emitDecoratorMetadata` off). Each has a class and one or more exact text
// edits; an edit whose text is not in the file exactly once stops the listing. A file
// that ends in .json is not parse-checked (tsconfig files hold comments). Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const TOKENS = "api-nest/src/tokens.mts";
const CONFIG = "api-nest/src/config/config.provider.mts";
const LOGGER = "api-nest/src/log/logger.provider.mts";
const CORE = "api-nest/src/core/core.module.mts";
const STORE = "api-nest/src/store/store.module.mts";
const PARSER = "api-nest/src/orders/order-parser.mts";
const SERVICE = "api-nest/src/orders/orders.service.mts";
const ORDERS = "api-nest/src/orders/orders.module.mts";
const APP = "api-nest/src/app.module.mts";
const TSCONFIG = "api-nest/tsconfig.json";
const BUILD = "api-nest/tsconfig.build.json";
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // tokens: the description is the name in an error message
  m(TOKENS, "token name", [`Symbol("CONFIG")`, `Symbol("CONFIGX")`]),
  m(TOKENS, "token name", [`Symbol("LOGGER")`, `Symbol("LOGGERX")`]),
  m(TOKENS, "token name", [`Symbol("ORDER_STORE")`, `Symbol("ORDER_STOREX")`]),
  m(TOKENS, "token shared", [`export const LOGGER = Symbol("LOGGER");`,
    `export const LOGGER = CONFIG;`]),
  // CONFIG and LOGGER providers
  m(CONFIG, "environment", [`loadConfig(process.env)`, `loadConfig({})`]),
  m(CONFIG, "token", [`provide: CONFIG,`, `provide: LOGGER,`]),
  m(LOGGER, "inject", [`    inject: [CONFIG],\n`, ``]),
  m(LOGGER, "level", [`level: config.LOG_LEVEL`, `level: "info"`]),
  m(LOGGER, "child", [`.child({ app: "api-nest" })`, ``]),
  m(LOGGER, "field", [`{ app: "api-nest" }`, `{ app: "api" }`]),
  m(LOGGER, "field", [`{ app: "api-nest" }`, `{ service: "api-nest" }`]),
  m(LOGGER, "default sink", [`sink: Sink = stdoutSink()`, `sink: Sink = () => {}`]),
  m(LOGGER, "token", [`provide: LOGGER,`, `provide: CONFIG,`]),
  // CoreModule
  m(CORE, "exports", [`exports: [CONFIG, LOGGER]`, `exports: [CONFIG]`]),
  m(CORE, "exports", [`exports: [CONFIG, LOGGER]`, `exports: [LOGGER]`]),
  m(CORE, "providers", [`providers: [configProvider(), loggerProvider()]`,
    `providers: [loggerProvider()]`]),
  m(CORE, "providers", [`providers: [configProvider(), loggerProvider()]`,
    `providers: [configProvider()]`]),
  // StoreModule
  m(STORE, "exports", [`exports: [ORDER_STORE]`, `exports: []`]),
  m(STORE, "imports", [`imports: [CoreModule],`, ``]),
  m(STORE, "inject", [`      inject: [CONFIG],\n`, ``]),
  m(STORE, "directory", [`openOrderStore(config.DATA_DIR)`, `openOrderStore(".dev-orders")`]),
  m(STORE, "hook", [`  async onModuleDestroy(): Promise<void> {\n    await this.store.close();\n  }\n`,
    `  async onModuleDestroy(): Promise<void> {}\n`]),
  m(STORE, "hook name", [`async onModuleDestroy()`, `async onModuleInit()`]),
  m(STORE, "token", [`@Inject(ORDER_STORE) store: OrderStore`, `@Inject(CONFIG) store: OrderStore`]),
  // OrderParser and OrdersService
  m(PARSER, "decorator", [`@Injectable()\n`, ``]),
  m(PARSER, "delegate", [`return parseSupplierOrder(raw);`, `return parseSupplierOrder({});`]),
  m(SERVICE, "decorator", [`@Injectable()\n`, ``]),
  m(SERVICE, "token", [`@Inject(ORDER_STORE) store: OrderStore,\n    @Inject(LOGGER) logger: Logger,`,
    `@Inject(LOGGER) store: OrderStore,\n    @Inject(ORDER_STORE) logger: Logger,`]),
  m(SERVICE, "token", [`@Inject(LOGGER) logger: Logger`, `@Inject(CONFIG) logger: Logger`]),
  m(SERVICE, "parameter order", [`    @Inject(LOGGER) logger: Logger,\n    parser: OrderParser,`,
    `    parser: OrderParser,\n    @Inject(LOGGER) logger: Logger,`]),
  m(SERVICE, "message", [`"order placed"`, `"order placedX"`]),
  m(SERVICE, "logged ref", [`{ ref: parsed.value.ref }`, `{ ref: "x" }`]),
  m(SERVICE, "logged ref", [`{ ref: parsed.value.ref }`, `{}`]),
  m(SERVICE, "error message", [`message: parsed.error.message`, `message: "invalid"`]),
  m(SERVICE, "find", [`return this.store.get(ref);`, `return undefined;`]),
  m(SERVICE, "order", [`    await this.store.put(parsed.value);\n    this.logger.info("order placed", { ref: parsed.value.ref });\n`,
    `    this.logger.info("order placed", { ref: parsed.value.ref });\n    await this.store.put(parsed.value);\n`]),
  // OrdersModule and AppModule
  m(ORDERS, "providers", [`providers: [OrderParser, OrdersService]`, `providers: [OrdersService]`]),
  m(ORDERS, "exports", [`exports: [OrdersService]`, `exports: []`]),
  m(ORDERS, "imports", [`imports: [StoreModule, CoreModule]`, `imports: [CoreModule]`]),
  m(ORDERS, "imports", [`imports: [StoreModule, CoreModule]`, `imports: [StoreModule]`]),
  m(APP, "imports", [`imports: [CoreModule, StoreModule, OrdersModule]`,
    `imports: [CoreModule, StoreModule]`]),
  m(APP, "imports", [`imports: [CoreModule, StoreModule, OrdersModule]`,
    `imports: [StoreModule, OrdersModule]`]),
  m(APP, "imports", [`imports: [CoreModule, StoreModule, OrdersModule]`,
    `imports: [CoreModule, OrdersModule]`]),
  // the build configuration
  m(TSCONFIG, "build", [`    "emitDecoratorMetadata": true`, `    "emitDecoratorMetadata": false`]),
  m(TSCONFIG, "build", [`    "experimentalDecorators": true,\n`, ``]),
  m(BUILD, "build", [`    "rewriteRelativeImportExtensions": true,\n`, ``]),
  m(BUILD, "build", [`    "sourceMap": true,\n`, ``]),
  // a factory that never settles, with a timer that keeps the process alive: a hang
  m(STORE, "hang", [`useFactory: async (config: Config) => openOrderStore(config.DATA_DIR),`,
    `useFactory: async (config: Config) => {\n        await new Promise(() => setInterval(() => {}, 1000));\n        return openOrderStore(config.DATA_DIR);\n      },`]),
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
