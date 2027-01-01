// file: examples/5.6/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.6.14): semantic changes
// the generator of ../mutate.mjs does not invent (a binding, a prediction, a status
// code, a regular expression, a timeout). Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.6/solutions";
const TID = `${S}/ex-tenant-id/tenant-id.mts`;
const SCH = `${S}/ex-schema/schema.mts`;
const PRI = `${S}/ex-principal/principal.mts`;
const COL = `${S}/ex-collide/collide.mts`;
const BOD = `${S}/ex-body-limit/body-limit.mts`;
const BRK = `${S}/ex-break/break.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(TID, "regex", ["{0,31}$/;", "{0,32}$/;"]),
  m(TID, "regex", ["[a-z0-9-]", "[a-z0-9.-]"]),
  m(TID, "regex", ["[a-z0-9-]", "[a-z0-9./-]"]),
  m(TID, "regex", ["/^[a-z][a-z0-9-]", "/[a-z][a-z0-9-]"]),
  m(TID, "regex", ["/^[a-z][a-z0-9-]", "/^[a-zA-Z][a-z0-9-]"]),
  m(TID, "schema", ["z.string().regex(TENANT_ID)", "z.string().min(1)"]),
  m(TID, "schema", ["z.string().regex(TENANT_ID)", "z.string().optional()"]),
  m(TID, "message", ["`invalid configuration: ${", "`invalid config: ${"]),
  m(TID, "message", ["${[...new Set(paths)].join(\", \")}`", "${[...new Set(paths)].join(\", \")} ${String(raw[\"TENANT_ID\"])}`"]),
  m(TID, "message", ["issue.path.join(\".\")", "issue.message"]),
  m(TID, "message", ["[...new Set(paths)]", "paths"]),
  m(TID, "result", ["return Object.freeze({ id: parsed.data.TENANT_ID });", "return { id: parsed.data.TENANT_ID };"]),
  m(TID, "result", ["id: parsed.data.TENANT_ID", "id: raw[\"TENANT_ID\"] ?? \"\""]),
  m(TID, "result", ["id: parsed.data.TENANT_ID", "id: parsed.data.TENANT_ID.toUpperCase()"]),
  m(TID, "guard", ["if (!parsed.success) {", "if (false) {"]),
  m(TID, "namespace", ['registerAs("tenant", () => {', 'registerAs("tenants", () => {']),
  m(TID, "given", ["ignoreEnvFile: true, load: [namespace]", "ignoreEnvFile: true, load: [namespace], skipProcessEnv: true"]),
  m(SCH, "option", ["validationSchema: schema", "validate: (raw) => raw"]),
  m(SCH, "option", ["envFilePath: file, validationSchema: schema", "envFilePath: file, validate: (raw) => raw, validationSchema: schema"]),
  m(SCH, "option", ["envFilePath: file, validationSchema", "ignoreEnvFile: true, validationSchema"]),
  m(SCH, "schema", ["z.coerce.number()", "z.number()"]),
  m(SCH, "schema", ["z.coerce.number().int()", "z.coerce.number()"]),
  m(SCH, "schema", ["z.string().min(16)", "z.string()"]),
  m(SCH, "schema", ["PORT: z.coerce", "PORT: z.coerce"], ["API_TOKEN: z.string().min(16)", "API_TOKEN: z.string().min(16).optional()"]),
  m(SCH, "given", ["      return app.get(ConfigService).get(\"PORT\");", "      return app.get(ConfigService).get(\"API_TOKEN\");"]),
  m(SCH, "given", ["    for (const key of Object.keys(process.env)) {\n      if (!(key in before)) delete process.env[key];\n    }\n", ""]),
  m(SCH, "given", ["    Object.assign(process.env, before);\n", ""]),
  m(PRI, "scope", ["@Injectable({ scope: Scope.REQUEST })", "@Injectable()"]),
  m(PRI, "lazy", ["    const principal = this.req.principal;\n    if (principal === undefined) throw new Error(\"no principal on this request\");\n    return principal.tenantId;", "    return this.seen;"], ["  readonly req: Tagged;\n  constructor(@Inject(REQUEST) req: Tagged) {\n    this.req = req;\n  }", "  readonly req: Tagged;\n  readonly seen: string;\n  constructor(@Inject(REQUEST) req: Tagged) {\n    this.req = req;\n    this.seen = req.principal?.tenantId ?? \"\";\n  }"]),
  m(PRI, "fail closed", ["if (principal === undefined) throw new Error(\"no principal on this request\");", "if (principal === undefined) return \"\";"]),
  m(PRI, "fail closed", ["if (principal === undefined) throw new Error(\"no principal on this request\");", "if (principal === undefined) return \"t-acme\";"]),
  m(PRI, "message", ["\"no principal on this request\"", "\"no principal\""]),
  m(PRI, "result", ["return principal.tenantId;", "return principal.tenantId.toUpperCase();"]),
  m(PRI, "tokens", ['["tok-gus", { tenantId: "t-globex" }]', '["tok-gus", { tenantId: "t-acme" }]']),
  m(PRI, "tokens", ['["tok-ana", { tenantId: "t-acme" }]', '["tok-ana", { tenantId: "t-globex" }]']),
  m(PRI, "guard", ["if (principal === undefined) throw new UnauthorizedException();\n    req.principal = principal;", "req.principal = principal;"], ["import { Controller, Get, Inject, Injectable, Scope, UnauthorizedException }", "import { Controller, Get, Inject, Injectable, Scope }"], ["    const principal = TOKENS.get(", "    const principal: Principal | undefined = TOKENS.get("]),
  m(PRI, "guard", ["throw new UnauthorizedException();", "throw new ForbiddenException();"], ["import { Controller, Get, Inject, Injectable, Scope, UnauthorizedException }", "import { Controller, ForbiddenException, Get, Inject, Injectable, Scope, UnauthorizedException }"]),
  m(PRI, "guard", ["    req.principal = principal;\n", "    req.principal = { tenantId: \"t-acme\" };\n"]),
  m(PRI, "route", ["@Controller(\"me\")", "@Controller(\"you\")"]),
  m(PRI, "route", ["return { tenant: this.who.tenantId() };", "return { tenant: this.who.tenantId(), extra: 1 } as { tenant: string };"]),
  m(COL, "test", ['as("u-ab", () => cache.set("only-ab", "2"));\n', ""]),
  m(COL, "test", ['as("u-ab", () => cache.set("only-ab", "2"));', 'as("u-b", () => cache.set("only-ab", "2"));']),
  m(COL, "test", ['as("u-a", () => cache.set("only-a", "1"));', 'as("u-x", () => cache.set("only-a", "1"));']),
  m(COL, "test", ['as("t-globex", () => cache.set("k", "globex"));\n', ""]),
  m(COL, "test", ['as("t-globex", () => cache.set("k", "globex"));', 'as("t-globex", () => cache.set("j", "globex"));']),
  m(COL, "test", ['if (as("t-acme", () => cache.get("k")) !== "acme") return false;\n', ""]),
  m(COL, "test", ['if (as("t-globex", () => cache.get("k")) !== "globex") return false;\n', ""]),
  m(COL, "test", ["return mine.length === 1 && mine[0] === \"only-a\";", "return mine[0] === \"only-a\";"]),
  m(COL, "test", ["return mine.length === 1 && mine[0] === \"only-a\";", "return mine.length === 1;"]),
  m(COL, "test", ["return mine.length === 1 && mine[0] === \"only-a\";", "return true;"]),
  m(COL, "test", ["const mine = as(\"u-a\", () => cache.keys());", "const mine = as(\"u-ab\", () => cache.keys());"]),
  m(BOD, "schema", ["bodyLimit: z.number().int().min(1).max(10_485_760),", "bodyLimit: z.number().int().min(1).max(10_485_760).optional(),"]),
  m(BOD, "schema", ["bodyLimit: z.number().int().min(1)", "bodyLimit: z.number().min(1)"]),
  m(BOD, "schema", ["tenants: z.record(z.string().regex(TENANT_ID), limits.partial()),", "tenants: z.record(z.string().regex(TENANT_ID), limits),"]),
  m(BOD, "schema", ["tenants: z.record(z.string().regex(TENANT_ID), limits.partial()),", "tenants: z.record(z.string(), limits.partial()),"]),
  m(BOD, "message", ["`invalid configuration: ${[...new Set(paths)].join(\", \")}`", "`invalid configuration: ${paths[0] ?? \"\"}`"]),
  m(BOD, "message", ["`unknown tenant ${id}`", "`unknown tenant`"]),
  m(BOD, "lookup", ["!Object.hasOwn(this.cfg.tenants, id)", "!(id in this.cfg.tenants)"]),
  m(BOD, "lookup", ["if (!Object.hasOwn(this.cfg.tenants, id)) throw new Error(`unknown tenant ${id}`);\n", ""]),
  m(BOD, "lookup", ["{ ...this.cfg.defaults, ...this.cfg.tenants[id] }.bodyLimit", "{ ...this.cfg.tenants[id], ...this.cfg.defaults }.bodyLimit"]),
  m(BOD, "lookup", ["{ ...this.cfg.defaults, ...this.cfg.tenants[id] }.bodyLimit", "this.cfg.defaults.bodyLimit"]),
  m(BOD, "lookup", ["if (id === undefined) return this.cfg.defaults.bodyLimit;", "if (id === undefined) return 1_048_576;"]),
  m(BOD, "lookup", ["const id = box.getStore(); // peek: a public route has no tenant", "const id = box.getStore() ?? \"t-acme\";"]),
  m(BOD, "accepts", ["return bytes <= this.bodyLimit();", "return bytes < this.bodyLimit();"]),
  m(BOD, "accepts", ["return bytes <= this.bodyLimit();", "return bytes <= this.cfg.defaults.bodyLimit;"]),
  m(BOD, "result", ["return Object.freeze(parsed.data);", "return parsed.data;"]),
  m(BOD, "given", ["const TENANT_ID = /^[a-z][a-z0-9-]{0,31}$/;", "const TENANT_ID = /^[a-z][a-z0-9.-]{0,31}$/;"]),
  m(BRK, "leak", ["filter((key) => key.startsWith(current()))", "filter((key) => key.startsWith(`${current()}:`))"]),
  m(BRK, "leak", ["filter((key) => key.startsWith(current()))", "filter((key) => key.length > 0)"]),
  m(BRK, "leak", ["filter((key) => key.startsWith(current()))", "filter((key) => key.includes(current()))"]),
  m(BRK, "leak", ["    list: () => [...rows.keys()].filter((key) => key.startsWith(current()))\n      .map((key) => key.slice(current().length + 1)),\n  };\n}\n\n// Given", "    list: () => [...rows.keys()].filter((key) => key.startsWith(current()))\n      .map((key) => key.slice(current().length + 1)),\n    get: (ref) => rows.get(ref),\n  };\n}\n\n// Given"]),
  m(BRK, "leak", ["    ...correct(rows),\n", "    ...correct(rows),\n    put: (ref, note) => void rows.set(ref, note),\n"]),
  m(BRK, "correct", ["put: (ref, note) => void rows.set(`${current()}:${ref}`, note),", "put: (ref, note) => void rows.set(`${current()}${ref}`, note),"]),
  m(BRK, "correct", ["get: (ref) => rows.get(`${current()}:${ref}`),", "get: (ref) => rows.get(ref),"]),
  m(BRK, "correct", ["    list: () => [...rows.keys()].filter((key) => key.startsWith(`${current()}:`))", "    list: () => [...rows.keys()].filter((key) => key.startsWith(current()))"]),
  m(BRK, "correct", ["      .map((key) => key.slice(current().length + 1)),\n  };\n}\n\n// The leak", "      .map((key) => key),\n  };\n}\n\n// The leak"]),
  m(BRK, "suite", ['return as("t-globex", () => r.get("PO-1")) === undefined;', 'return true;']),
  m(BRK, "suite", ['return as("t-acme", () => r.get("PO-2")) === "acme";', 'return as("t-acme", () => r.get("PO-2")) !== undefined;']),
  m(BRK, "suite", ['return as("t-a", () => r.list()).join() === "PO-5";', 'return as("t-a", () => r.list()).length >= 1;']),
  m(BRK, "suite", ['as("t-ab", () => r.put("PO-6", "x"));\n', ""]),
  m(BRK, "given", ["const current = (): string => {\n  const id = box.getStore();\n  if (id === undefined) throw new Error(\"no tenant resolved: fail closed\");\n  return id;\n};", "const current = (): string => box.getStore() ?? \"t-acme\";"]),
].map((x, i) => ({ id: i + 1, ...x }));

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
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: from.trim(), to: to.trim() === "" ? "(deleted)" : to.trim(),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  writeFileSync(join(target, mutant.file),
    change(mutant, readFileSync(join(root, mutant.file), "utf8")));
  console.log("ok");
}
