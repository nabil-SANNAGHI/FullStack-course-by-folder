// file: examples/5.10/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.10.11), copied from
// examples/5.9/lab-a-manual-mutants.mjs (Section 5.9.11): the changes the generator of
// mutate.mjs does not make, because they touch a decorator, a module option, a regular
// expression, a list of names, or a changed line of the host, the root module, the core
// module or the entry point. Each has a class and one or more exact text edits; an edit
// whose text is not in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.10.11).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const LOGGER = `${S}observability/nest-logger.mts`;
const INDICATOR = `${S}observability/readiness.indicator.mts`;
const CONTROLLER = `${S}observability/health-details.controller.mts`;
const MODULE = `${S}observability/observability.module.mts`;
const HOST = `${S}nest-host.mts`;
const APP = `${S}app.module.mts`;
const CORE = `${S}core/core.module.mts`;
const STARTUP = `${S}startup/startup-log.service.mts`;
const SERVE = "api-nest/bin/serve-nest.mts";
const m = (file, cls, ...edits) => ({ file, cls, edits });
const BOOT = '  "NestFactory", "InstanceLoader", "RoutesResolver", "RouterExplorer", "NestApplication",';
export const MUTANTS = [
  // the logger adapter
  m(LOGGER, "boot contexts", [BOOT, '  "Unused",']),
  m(LOGGER, "boot context removed", ['"NestFactory", "InstanceLoader"', '"InstanceLoader"']),
  m(LOGGER, "boot context removed", ['"InstanceLoader", "RoutesResolver"', '"RoutesResolver"']),
  m(LOGGER, "boot context removed", ['"RoutesResolver", "RouterExplorer"', '"RouterExplorer"']),
  m(LOGGER, "boot context removed", ['"RouterExplorer", "NestApplication"', '"NestApplication"']),
  m(LOGGER, "boot context removed", ['"RouterExplorer", "NestApplication",', '"RouterExplorer",']),
  m(LOGGER, "boot level", ['BOOT_CONTEXTS.has(context) ? "debug" : "info"',
    'BOOT_CONTEXTS.has(context) ? "info" : "info"']),
  m(LOGGER, "boot level", ['BOOT_CONTEXTS.has(context) ? "debug" : "info"', '"debug"']),
  m(LOGGER, "stack pattern", ["/\\n\\s+at /", "/ZZZ/"]),
  m(LOGGER, "stack pattern", ["/\\n\\s+at /", "/\\n\\s*at /"]),
  m(LOGGER, "stack pattern", ["/\\n\\s+at /", "/\\s+at /"]),
  m(LOGGER, "two strings swapped", [
    "return { context: strings.at(-1), stack: strings.at(-2), values };",
    "return { context: strings.at(-2), stack: strings.at(-1), values };"]),
  m(LOGGER, "one string", ["const only = strings.length === 1 ? strings[0] : undefined;",
    "const only = strings[0];"]),
  m(LOGGER, "context dropped", ['    if (context !== undefined) fields["context"] = context;\n', ""]),
  m(LOGGER, "params dropped", ['    if (values.length > 0) fields["params"] = values;\n', ""]),
  m(LOGGER, "field name", ['fields["params"] = values', 'fields["values"] = values']),
  m(LOGGER, "field name", ['fields["context"] = context', 'fields["ctx"] = context']),
  m(LOGGER, "error level", ['this.write("error", message, context, values, stack === undefined ? {} : { stack });',
    'this.write("info", message, context, values, stack === undefined ? {} : { stack });']),
  m(LOGGER, "error stack dropped", [
    'this.write("error", message, context, values, stack === undefined ? {} : { stack });',
    'this.write("error", message, context, values, {});']),
  m(LOGGER, "warn level", ['this.write("warn", message, context, values);',
    'this.write("info", message, context, values);']),
  m(LOGGER, "debug level", ['this.write("debug", message, context, values);',
    'this.write("info", message, context, values);']),
  m(LOGGER, "verbose dropped", ["    this.debug(message, ...params);\n", ""]),
  m(LOGGER, "verbose level", ["    this.debug(message, ...params);", "    this.log(message, ...params);"]),
  m(LOGGER, "fatal flag", ["{ fatal: true } : { fatal: true, stack }", "{} : { stack }"]),
  m(LOGGER, "fatal level", ['this.write("error", message, context, values, extra);',
    'this.write("warn", message, context, values, extra);']),
  m(LOGGER, "fatal stack", ["{ fatal: true } : { fatal: true, stack }", "{ fatal: true } : { fatal: true }"]),
  m(LOGGER, "error message", ['      fields["err"] = message;\n      this.logger[level](message.message, fields);',
    '      this.logger[level](message.message, fields);']),
  m(LOGGER, "error message", ['this.logger[level](message.message, fields);',
    'this.logger[level](String(message), fields);']),
  m(LOGGER, "object message", ['      fields["message"] = message;\n', ""]),
  m(LOGGER, "object label", ['this.logger[level]("(object)", fields);',
    'this.logger[level]("object", fields);']),
  // the readiness indicator
  m(INDICATOR, "always up", ["reasons.length === 0\n      ? session.up({ state }) : session.down({ state, reasons });",
    "session.up({ state });"]),
  m(INDICATOR, "inverted", ["reasons.length === 0\n", "reasons.length > 0\n"]),
  m(INDICATOR, "reasons dropped", ["session.down({ state, reasons })", "session.down({ state })"]),
  m(INDICATOR, "state dropped", ["session.up({ state })", "session.up()"]),
  m(INDICATOR, "key ignored", ["this.indicators.check(key)", 'this.indicators.check("x")']),
  // the details route
  m(CONTROLLER, "roles dropped", ['@Roles(["staff"])\n', ""]),
  m(CONTROLLER, "roles widened", ['@Roles(["staff"])', '@Roles(["staff", "shopper"])']),
  m(CONTROLLER, "status dropped", ["      res.status(503);\n", ""]),
  m(CONTROLLER, "status changed", ["res.status(503);", "res.status(500);"]),
  m(CONTROLLER, "rethrow all", ["if (!(error instanceof ServiceUnavailableException)) throw error;",
    "throw error;"]),
  m(CONTROLLER, "swallow all", ["if (!(error instanceof ServiceUnavailableException)) throw error;",
    ""]),
  m(CONTROLLER, "fallback removed", ['  @All()\n  other(): never {\n    throw new MethodNotAllowed("GET");\n  }\n', ""]),
  m(CONTROLLER, "allow header", ['new MethodNotAllowed("GET")', 'new MethodNotAllowed("POST")']),
  m(CONTROLLER, "healthcheck decorator", ["  @HealthCheck()\n", ""]),
  m(CONTROLLER, "route", ['@Controller("health/details")', '@Controller("health/detail")']),
  m(CONTROLLER, "check key", ['this.readiness.check("readiness")', 'this.readiness.check("ready")']),
  // the module
  m(MODULE, "graceful timeout", ["gracefulShutdownTimeoutMs: 0,", "gracefulShutdownTimeoutMs: 1,"]),
  m(MODULE, "error log style", ['errorLogStyle: "json",', 'errorLogStyle: "pretty",']),
  m(MODULE, "controller removed", ["controllers: [HealthDetailsController],", "controllers: [],"]),
  m(MODULE, "indicator removed", ["        ReadinessIndicator, { provide: READINESS, useValue: options.readiness },",
    "        { provide: READINESS, useValue: options.readiness },"]),
  m(MODULE, "source dropped", ["useValue: options.readiness", "useValue: async () => ({ state: \"ready\", reasons: [] })"]),
  // the host
  m(HOST, "logger not installed", ["      created.useLogger(created.get(NestLogger));\n", ""]),
  m(HOST, "logs not buffered", ["bufferLogs: true, ", "bufferLogs: false, "]),
  m(HOST, "logger before init", ["      created.useLogger(created.get(NestLogger));\n      await created.init();",
    "      await created.init();\n      created.useLogger(created.get(NestLogger));"]),
  m(HOST, "health never attached", ["      health = attached;\n", ""]),
  m(HOST, "starting is ready", ['reasons: ["starting"] }', "reasons: [] }"]),
  m(HOST, "starting state", ['{ state: "starting", reasons: ["starting"] }', '{ state: "ready", reasons: ["starting"] }']),
  m(HOST, "readiness ignores health", ["health?.snapshot() ??", "undefined ??"]),
  m(HOST, "option dropped", ["bodyLimit, observability: { readiness },", "bodyLimit,"]),
  m(HOST, "closes twice", ["      app = undefined;\n", ""]),
  m(HOST, "close skipped", ["      await open?.close();", ""]),
  // the root module, the core module, the entry point
  m(APP, "never registered", ["        ...(observability === undefined\n          ? [] : [ObservabilityModule.register(observability)]),\n", ""]),
  m(APP, "always registered", ["...(observability === undefined\n          ? [] : [ObservabilityModule.register(observability)]),",
    "ObservabilityModule.register(observability as never),"]),
  m(APP, "inverted", ["observability === undefined\n          ? []", "observability !== undefined\n          ? []"]),
  m(CORE, "logger not provided", ["        NestLogger,\n", ""]),
  m(CORE, "logger not exported", ["exports: [CONFIG, LOGGER, NestLogger],", "exports: [CONFIG, LOGGER],"]),
  m(STARTUP, "signal", ["signal: signal ?? null", "signal: null"]),
  m(STARTUP, "ready field", [", { sinceStartMs: Math.round(performance.now()) }", ""]),
  m(STARTUP, "ready field", ["{ sinceStartMs: Math.round(performance.now()) }", "{ sinceStartMs: 0 }"]),
  m(SERVE, "attach removed", ["host.attach(app.health);\n", ""]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-a-mutants.sh.
function parses(text) {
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
  if (!parses(text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
