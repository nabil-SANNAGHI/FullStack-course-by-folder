// file: examples/5.4/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.4.12), copied from
// examples/5.4/lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does not
// make, because they touch a route order, an option object, a provider list, an Express
// setting, the gate of the shared suite or the arguments of a test file. The six that
// say "Lab A survivor" are the hand-written survivors of Section 5.4.11, applied to the
// Lab B tree so that Lab B's tests meet them. Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing. A
// mutant of a test file asks whether the test still passes with that argument changed.
// Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const CONTROLLER = "api-nest/src/orders/orders.controller.mts";
const SERVICE = "api-nest/src/orders/orders.service.mts";
const STORE = "api-nest/src/store/store.module.mts";
const APP = "api-nest/src/app.module.mts";
const HOST = "api-nest/src/nest-host.mts";
const SUITE = "api-contract/order-api.suite.mts";
const CONTRACT = "api-nest/test/contract.test.mts";
const SETTINGS = "api-nest/test/host-settings.test.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
const EXPORT_ROUTE = `  // Declared before ":ref": "export" would otherwise be read as a ref (Section 5.4.2).
  @Get("export")
  exportAll(): StreamableFile {
    return new StreamableFile(this.orders.exportLines(), {
      type: "application/x-ndjson",
    });
  }

`;
const ONE_ROUTE = `  @Get(":ref")
  one(@Param("ref") ref: string): SupplierOrder {
    const order = this.orders.find(ref);
    if (order === undefined) {
      throw new NotFoundException({ error: { code: "NOT_FOUND" } });
    }
    return order;
  }
`;
const GATE = `  const limit = features.pipeline === false
    ? { ...always, skip: "needs the request pipeline (Chapter 5.5)" }
    : always;`;
export const MUTANTS = [
  // the controller: the export route
  m(CONTROLLER, "route order", [EXPORT_ROUTE + ONE_ROUTE, ONE_ROUTE + "\n" + EXPORT_ROUTE.trimEnd() + "\n"]),
  m(CONTROLLER, "export path", [`@Get("export")`, `@Get("exports")`]),
  m(CONTROLLER, "export type", [`type: "application/x-ndjson"`, `type: "application/json"`]),
  m(CONTROLLER, "export type", [`this.orders.exportLines(), {
      type: "application/x-ndjson",
    })`, `this.orders.exportLines())`]),
  m(CONTROLLER, "export body", [`return new StreamableFile(this.orders.exportLines(), {
      type: "application/x-ndjson",
    });`, `return [] as never;`]),
  // the Lab A survivors, applied to the Lab B tree
  m(CONTROLLER, "factory", [`.join("; ")`, `.join(", ")`]),
  m(CONTROLLER, "factory", [`issues.map((issue) => issue.message)`,
    `issues.slice(0, 1).map((issue) => issue.message)`]),
  m(CONTROLLER, "status", [`@HttpCode(HttpStatus.CREATED)`, `@HttpCode(HttpStatus.OK)`]),
  m(CONTROLLER, "status", [`  @HttpCode(HttpStatus.CREATED)\n`, ``]),
  m(CONTROLLER, "decorator order", [`  @Post()\n  @HttpCode(HttpStatus.CREATED)\n`,
    `  @HttpCode(HttpStatus.CREATED)\n  @Post()\n`]),
  m(CONTROLLER, "find forwarding", [`this.orders.find(ref)`, `this.orders.find(ref.toUpperCase())`]),
  m(SERVICE, "decorator", [`@Injectable()\n`, ``]),
  m(SERVICE, "export", [`return this.orders.exportLines();`, `return this.orders.exportLines().pause();`]),
  m(SERVICE, "token", [`@Inject(EXPORT_LINES) lines: ExportLines,`, `@Inject(LOGGER) lines: ExportLines,`]),
  // the store module: the EXPORT_LINES provider of both forms
  m(STORE, "log name", [`path.join(config.DATA_DIR, LOG_NAME)`, `path.join(config.DATA_DIR, "orders.log")`]),
  m(STORE, "log folder", [`path.join(config.DATA_DIR, LOG_NAME)`, `path.join(".", LOG_NAME)`]),
  m(STORE, "borrowed export", [`{ provide: EXPORT_LINES, useValue: exportLines }`,
    `{ provide: EXPORT_LINES, useValue: noExport }`]),
  m(STORE, "provider removed", [`            { provide: EXPORT_LINES, useValue: exportLines },\n`, ``]),
  m(STORE, "provider removed", [`            {
              provide: EXPORT_LINES,
              inject: [CONFIG],
              useFactory: (config: Config): ExportLines => () =>
                createReadStream(path.join(config.DATA_DIR, LOG_NAME)),
            },
`, ``]),
  m(STORE, "exports", [`exports: [ORDER_STORE, EXPORT_LINES]`, `exports: [ORDER_STORE]`]),
  m(STORE, "default", [`const { store, exportLines = noExport } = options;`,
    `const { store, exportLines } = options;`]),
  m(STORE, "default", [`  throw new Error("a borrowed store needs exportLines to export");`,
    `  return undefined as never;`]),
  m(STORE, "inject removed", [`              inject: [CONFIG],
              useFactory: (config: Config): ExportLines`, `              inject: [],
              useFactory: (config: Config): ExportLines`]),
  // the application module and the host
  m(APP, "not forwarded", [`StoreModule.forRoot({ store, exportLines })`, `StoreModule.forRoot({ store })`]),
  m(HOST, "not forwarded", [`AppModule.register({ env, logger, store, exportLines })`,
    `AppModule.register({ env, logger, store })`]),
  m(HOST, "setting", [`settings.set("etag", false)`, `settings.set("etag", "weak")`]),
  m(HOST, "setting", [`settings.enable("strict routing")`, `settings.disable("strict routing")`]),
  m(HOST, "setting", [`settings.enable("case sensitive routing")`, `settings.disable("case sensitive routing")`]),
  m(HOST, "setting", [`settings.disable("x-powered-by")`, `settings.enable("x-powered-by")`]),
  m(HOST, "adapter", [`new ExpressAdapter(settings)`, `new ExpressAdapter()`]),
  m(HOST, "adapter", [`NestFactory.create(root, new ExpressAdapter(settings), quiet)`,
    `NestFactory.create(root, quiet)`]),
  m(HOST, "body parser flag", [`bodyParser: false`, `bodyParser: true`]),
  m(HOST, "body parser flag", [`, bodyParser: false }`, ` }`]),
  m(HOST, "body parser", [`  created.useBodyParser("json", { limit: bodyLimit }); // before init(): the body\n`, ``]),
  m(HOST, "body parser", [`useBodyParser("json"`, `useBodyParser("urlencoded"`]),
  m(HOST, "limit", [`{ limit: bodyLimit }`, `{}`]),
  m(HOST, "limit", [`{ limit: bodyLimit }`, `{ limit: 1_048_576 }`]),
  m(HOST, "limit", [`bodyLimit = 1_048_576 }`, `bodyLimit }`]),
  m(HOST, "order", [`      created.useBodyParser("json", { limit: bodyLimit }); // before init(): the body
      await created.init();`, `      await created.init();
      created.useBodyParser("json", { limit: bodyLimit }); // before init(): the body`]),
  // the gate of the shared suite
  m(SUITE, "gate", [`features.pipeline === false`, `features.pipeline !== false`]),
  m(SUITE, "gate", [`features.pipeline === false`, `features.pipeline === true`]),
  m(SUITE, "gate", [`{ ...always, skip: "needs the request pipeline (Chapter 5.5)" }`, `{ ...always }`]),
  m(SUITE, "gate", [GATE, `  const limit = always;`]),
  m(SUITE, "gate reason", [`skip: "needs the request pipeline (Chapter 5.5)"`, `skip: "x"`]),
  m(SUITE, "case gated", [`a body that is not JSON is 400 BAD_JSON\`, limit`,
    `a body that is not JSON is 400 BAD_JSON\`, always`]),
  m(SUITE, "case gated", [`\${method} \${path} is 405 with Allow \${allow}\`, limit`,
    `\${method} \${path} is 405 with Allow \${allow}\`, always`]),
  m(SUITE, "case gated", [`a failing store is 500 INTERNAL with no message\`, limit`,
    `a failing store is 500 INTERNAL with no message\`, always`]),
  m(SUITE, "case ungated", [`GET /health is 200 {"status":"ok"}\`, always`,
    `GET /health is 200 {"status":"ok"}\`, limit`]),
  m(SUITE, "case ungated", [`a failing export ends the body, the server lives\`, always`,
    `a failing export ends the body, the server lives\`, limit`]),
  m(SUITE, "case ungated", [`GET /orders/export is NDJSON of every order\`, always`,
    `GET /orders/export is NDJSON of every order\`, limit`]),
  // the arguments of the Nest contract test
  m(CONTRACT, "argument", [`{ list: true, pipeline: false }`, `{ list: true }`]),
  m(CONTRACT, "argument", [`{ list: true, pipeline: false }`, `{ pipeline: false }`]),
  m(CONTRACT, "argument", [`openTempStore(scenario)`, `openTempStore()`]),
  m(CONTRACT, "cleanup", [`      await host.close();\n`, ``]),
  m(CONTRACT, "cleanup", [`      await fixture.dispose();\n`, ``]),
  m(CONTRACT, "cleanup", [`      server.closeAllConnections();\n`, ``]),
  // the options of the host tests
  m(SETTINGS, "argument", [`{ bodyLimit: size }`, `{ bodyLimit: size + 1 }`]),
  m(SETTINGS, "argument", [`start(t, "failing-put")`, `start(t, "normal")`]),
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
