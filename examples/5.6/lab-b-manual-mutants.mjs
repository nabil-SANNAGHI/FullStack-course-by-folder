// file: examples/5.6/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.6.12), in the form of
// lab-a-manual-mutants.mjs: the changes the generator of mutate.mjs does not make in
// the Scope.REQUEST fixture (api-nest/test/scoped-fixture.mts): the scope decorator,
// the lazy read of the principal, the chain, the two global bindings and the paths.
// Each has a class and one or more exact text edits; an edit whose text is not in the
// file exactly once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.6.12).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const FIXTURE = "api-nest/test/scoped-fixture.mts";
const m = (cls, ...edits) => ({ file: FIXTURE, cls, edits });
const REQ = "@Injectable({ scope: Scope.REQUEST })\nexport class ScopedTenant";
export const MUTANTS = [
  m("tenant scope removed", [REQ, "@Injectable()\nexport class ScopedTenant"]),
  m("principal read eagerly", ["    this.request = request; // not request.principal",
    "    this.request = { ...request } as GuardedRequest; // not request.principal"]),
  m("tenant never known", ["return this.request.principal?.tenantId;", "return undefined;"]),
  m("principal of the wrong request", ["return this.request.principal?.tenantId;",
    'return this.request.principal?.tenantId ?? "t-acme";']),
  m("guard scope ignored", ["  @Injectable({ scope })\n  class Guard",
    "  @Injectable()\n  class Guard"]),
  m("interceptor scope ignored", ["  @Injectable({ scope })\n  class Interceptor",
    "  @Injectable()\n  class Interceptor"]),
  m("chain broken", ["constructor(@Inject(below) next: Who)",
    "constructor(@Inject(ScopedTenant) next: Who)"]),
  m("chain cut at the guard", ["    constructor(@Inject(top) tenant: Who) {\n      built.guard",
    "    constructor(@Inject(ScopedTenant) tenant: Who) {\n      built.guard"]),
  m("chain cut at the interceptor",
    ["    constructor(@Inject(top) tenant: Who) {\n      built.interceptor",
      "    constructor(@Inject(ScopedTenant) tenant: Who) {\n      built.interceptor"]),
  m("chain cut at both", [
    "    constructor(@Inject(top) tenant: Who) {\n      built.guard",
    "    constructor(@Inject(ScopedTenant) tenant: Who) {\n      built.guard"], [
    "    constructor(@Inject(top) tenant: Who) {\n      built.interceptor",
    "    constructor(@Inject(ScopedTenant) tenant: Who) {\n      built.interceptor"]),
  m("link answers a fixed id", ["return this.below.id;", 'return "t-acme";']),
  m("guard binding removed", ["    { provide: APP_GUARD, useClass: Guard },\n", ""]),
  m("interceptor binding removed",
    ["    { provide: APP_INTERCEPTOR, useClass: Interceptor },\n", ""]),
  m("guard bound as interceptor", ["{ provide: APP_GUARD, useClass: Guard }",
    "{ provide: APP_INTERCEPTOR, useClass: Guard }"]),
  m("scoped path renamed", ['@Controller("scoped")', '@Controller("scopes")']),
  m("unrelated path renamed", ['@Controller("unrelated")', '@Controller("unrelates")']),
  m("counter not reset", ["  seen.length = 0;\n", ""]),
  m("counters reset to one", ["built[key] = 0;", "built[key] = 1;"]),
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
