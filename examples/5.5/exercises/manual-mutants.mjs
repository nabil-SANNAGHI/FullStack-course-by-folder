// file: examples/5.4/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.5.14): semantic changes
// the generator of ../mutate.mjs does not invent (a binding, a prediction, a status
// code, a regular expression, a timeout). Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.5/solutions";
const PUB = `${S}/ex-public/public.mts`;
const ORD = `${S}/ex-order/order.mts`;
const ENV = `${S}/ex-envelope/envelope.mts`;
const REF = `${S}/ex-refpipe/ref-pipe.mts`;
const DOM = `${S}/ex-domain/domain.mts`;
const DEA = `${S}/ex-deadline/deadline.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(PUB, "reflector", ["this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)", "this.reflector.get<boolean | undefined>(IS_PUBLIC, context.getHandler())"]),
  m(PUB, "reflector", ["this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)", "this.reflector.get<boolean | undefined>(IS_PUBLIC, context.getClass())"]),
  m(PUB, "reflector", ["getAllAndOverride<boolean | undefined>", "getAllAndMerge<boolean | undefined>"]),
  m(PUB, "targets", ["[context.getHandler(), context.getClass()]", "[context.getClass(), context.getHandler()]"]),
  m(PUB, "targets", ["[context.getHandler(), context.getClass()]", "[context.getHandler()]"]),
  m(PUB, "prefix", ['header.startsWith("Bearer ")', 'header.startsWith("Bearer")']),
  m(PUB, "prefix", [': "";\n    if (!TOKENS', ': header;\n    if (!TOKENS']),
  m(PUB, "header", ['request.headers["authorization"] ?? ""', 'request.headers["x-authorization"] ?? ""']),
  m(PUB, "header", ['request.headers["authorization"] ?? ""', 'request.headers["authorization"] ?? "Bearer tok-ana"']),
  m(PUB, "code", ['code: "UNAUTHENTICATED"', 'code: "UNAUTHORIZED"']),
  m(PUB, "throw", ["throw new UnauthorizedException(", "throw new ForbiddenException("], ['import { Controller, Get, Injectable, SetMetadata, UnauthorizedException }', 'import { Controller, ForbiddenException, Get, Injectable, SetMetadata, UnauthorizedException }']),
  m(PUB, "result", ["    return true;\n  }\n}\n\n// Given", "    return false;\n  }\n}\n\n// Given"]),
  m(PUB, "tokens", ['new Set(["tok-ana", "tok-bo"])', 'new Set(["tok-ana"])']),
  m(PUB, "routes", ["@SetMetadata(IS_PUBLIC, false) @Get(\"closed\")", "@Get(\"closed\")"]),
  m(PUB, "routes", ["@Public()\n@Controller(\"open\")", "@Controller(\"open\")"]),
  m(ORD, "prediction", ['"G1", "G2", "I1:in", "I2:in", "P:query", "handler", "I2:out", "I1:out",', '"G2", "G1", "I1:in", "I2:in", "P:query", "handler", "I2:out", "I1:out",']),
  m(ORD, "prediction", ['"handler", "I2:out", "I1:out",', '"handler", "I1:out", "I2:out",']),
  m(ORD, "prediction", ['"I2:in", "P:query", "handler"', '"I2:in", "handler"']),
  m(ORD, "prediction", ['"I1:in", "I2:in", "P:query", "handler"', '"I2:in", "I1:in", "P:query", "handler"']),
  m(ORD, "prediction", ['["G1", "G2", "F"]', '["G1", "G2", "I1:in", "F"]']),
  m(ORD, "prediction", ['["G1", "G2", "F"]', '["G2", "F"]']),
  m(ORD, "prediction", ['"I2:error", "I1:error", "F"', '"I1:error", "I2:error", "F"']),
  m(ORD, "prediction", ['"I2:error", "I1:error", "F"', '"I2:error", "I1:error"']),
  m(ORD, "prediction", ['"P:query", "I2:error"', '"P:body", "I2:error"']),
  m(ORD, "prediction", ['"P:query", "I2:error"', '"P:query", "handler", "I2:error"']),
  m(ORD, "guard", ['return !("x-deny" in', 'return ("x-deny" in']),
  m(ORD, "guard", ['note("G2");\n', ""]),
  m(ORD, "pipe", ['if (value === "bad") throw', 'if (value === "good") throw']),
  m(ORD, "interceptor", ["    error: () => note(`${name}:error`),\n", ""]),
  m(ORD, "interceptor", ["    next: () => note(`${name}:out`),\n", ""]),
  m(ORD, "binding", ["@UseGuards(G2)\n", ""]),
  m(ORD, "binding", ["  { provide: APP_PIPE, useClass: P },\n", ""]),
  m(ORD, "binding", ["  { provide: APP_FILTER, useClass: F },\n", ""]),
  m(ORD, "binding", ["  @UseInterceptors(I2) @Get()", "  @Get()"]),
  m(ORD, "binding", ["  { provide: APP_GUARD, useClass: G1 },\n  { provide: APP_INTERCEPTOR, useClass: I1 },\n", "  { provide: APP_INTERCEPTOR, useClass: I1 },\n  { provide: APP_GUARD, useClass: G1 },\n"]),
  m(ORD, "answer", [".status(400).json({ by: \"F\" })", ".status(500).json({ by: \"F\" })"]),
  m(ENV, "envelope", ["map((data) => ({ data }))", "map((data) => data)"]),
  m(ENV, "envelope", ["map((data) => ({ data }))", "map((data) => ({ data: [data] }))"]),
  m(ENV, "header", ['request.headers["x-cache-only"] === "1"', 'request.headers["x-cache-only"] === "2"']),
  m(ENV, "header", ['request.headers["x-cache-only"] === "1"', 'request.headers["x-cache-only"] !== undefined']),
  m(ENV, "header", ['request.headers["x-cache-only"]', 'request.headers["x-cache"]']),
  m(ENV, "stale", ["of({ stale: true })", "of({ stale: false })"]),
  m(ENV, "stale", [': next.handle();\n  }\n}\n\nexport const handled', ': of({ stale: false });\n  }\n}\n\nexport const handled']),
  m(ENV, "order", ["@UseInterceptors(Stale, Envelope)", "@UseInterceptors(Envelope, Stale)"]),
  m(ENV, "count", ["handled.calls += 1;", "handled.calls += 2;"]),
  m(REF, "normalise", ["value.trim().toUpperCase()", "value.toUpperCase()"]),
  m(REF, "normalise", ["value.trim().toUpperCase()", "value.trim()"]),
  m(REF, "normalise", ["return ref;\n  }", "return value as string;\n  }"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/^PO-\\d{1,7}$/"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/^PO-\\d{2,6}$/"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/PO-\\d{1,6}$/"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/^PO-\\d{1,6}/"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/^PO-\\d*$/"]),
  m(REF, "regex", ["/^PO-\\d{1,6}$/", "/^PO-[0-9a-z]{1,6}$/"]),
  m(REF, "type", ['typeof value === "string" ?', 'typeof value !== "string" ?']),
  m(REF, "type", ['value.trim().toUpperCase() : ""', 'value.trim().toUpperCase() : String(value)']),
  m(REF, "code", ['code: "INVALID_REF"', 'code: "INVALID"']),
  m(REF, "status", ["throw new BadRequestException(", "throw new NotFoundException("], ['import { BadRequestException, Controller, Get, Injectable, Param } from "@nestjs/common";', 'import { BadRequestException, Controller, Get, Injectable, NotFoundException, Param } from "@nestjs/common";']),
  m(REF, "route", ['@Param("ref", RefPipe)', '@Param("ref")']),
  m(DOM, "catch", ["@Catch(OutOfStock)", "@Catch()"]),
  m(DOM, "catch", ["@Catch(OutOfStock)", "@Catch(Error)"]),
  m(DOM, "status", [".status(409)", ".status(400)"]),
  m(DOM, "code", ['code: "OUT_OF_STOCK"', 'code: "OUT_OF_STOCKS"']),
  m(DOM, "body", ['.json({ error: { code: "OUT_OF_STOCK" } })', '.json({ error: { code: "OUT_OF_STOCK", sku: "S-1" } })']),
  m(DOM, "body", ['.json({ error: { code: "OUT_OF_STOCK" } })', '.json({ error: { code: "OUT_OF_STOCK", message: _error.message } })']),
  m(DOM, "binding", ["@UseFilters(StockFilter)\n", ""]),
  m(DEA, "deadline", ["timeout(30)", "timeout(300)"]),
  m(DEA, "deadline", ["timeout(30)", "timeout(100)"]),
  m(DEA, "deadline", ["timeout(30)", "timeout(10_000)"]),
  m(DEA, "rethrow", ["error instanceof TimeoutError", "true"]),
  m(DEA, "rethrow", ["error instanceof TimeoutError", "!(error instanceof TimeoutError)"]),
  m(DEA, "code", ['code: "TIMEOUT"', 'code: "DEADLINE"']),
  m(DEA, "status", ["new ServiceUnavailableException(", "new NotFoundException("]),
  m(DEA, "binding", ["@UseInterceptors(Deadline)\n", ""]),
  m(DEA, "handler", ["await sleep(150);", "await sleep(10);"]),
  m(DEA, "handler", ["    work.finished += 1;\n", ""]),
  m(DEA, "handler", ["    work.started += 1;\n", ""]),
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
