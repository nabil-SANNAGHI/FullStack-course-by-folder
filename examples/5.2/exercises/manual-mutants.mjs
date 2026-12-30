// file: examples/5.2/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.2.14): semantic changes
// the generator of ../mutate.mjs does not invent (a parameter removed, an order
// changed, a string or an option changed). Each has a class and one or more exact text
// edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.2/solutions";
const STACK = `${S}/ex-stack/stack.mts`;
const PARAMS = `${S}/ex-params/params.mts`;
const TYPED = `${S}/ex-typed/typed.mts`;
const V2 = `${S}/ex-v2/versions.mts`;
const COLLECT = `${S}/ex-collect/collect-validate.mts`;
const MID = `${S}/ex-midstream/midstream-test.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(STACK, "arity", ["(err: unknown, _req: Request, res: Response, _next: NextFunction)",
    "(err: unknown, _req: Request, res: Response)"]),
  m(STACK, "order", ["  addRoutes(app);\n  app.use(", "  app.use("],
    ["  });\n  return app;", "  });\n  addRoutes(app);\n  return app;"]),
  m(STACK, "leak", ["handleError(res, err, quiet);",
    "res.status(500).json({ error: { code: \"INTERNAL\", message: String(err) } });"]),
  m(STACK, "prediction", ["= \"default\"", "= \"early\""]),
  m(STACK, "prediction", ["= \"default\"", "= \"three\""]),
  m(PARAMS, "bounds", [".min(1)", ""]),
  m(PARAMS, "bounds", [".min(1)", ".min(2)"]),
  m(PARAMS, "place", ["validate({ params: refParams })", "validate({ query: refParams })"]),
  m(PARAMS, "layer", ["validate({ params: refParams }),\n    (req", "(req"]),
  m(PARAMS, "status", ["res.status(404)", "res.status(400)"]),
  m(TYPED, "code", ["validate({ body: orderBody }, { body: \"INVALID_ORDER\" })",
    "validate({ body: orderBody })"]),
  m(TYPED, "directive", ["      // @ts-expect-error a SupplierOrder has no `nope`\n", ""]),
  m(TYPED, "layer", ["validate({ body: orderBody }, { body: \"INVALID_ORDER\" }),\n    (req, res)",
    "(req, res)"]),
  m(TYPED, "claim", ["unknown, SupplierOrder>;", "unknown, unknown>;"]),
  m(TYPED, "lie", ["app.post(\"/orders\", (req: Claimed, res: Response)",
    "app.post(\"/orders\", validate({ body: orderBody }), (req: Claimed, res: Response)"]),
  m(TYPED, "answer", ["void req.body.nope;\n      res.status(201).json({ ref: req.body.ref, lines: Array.isArray(req.body.lines) });",
    "void req.body.nope;\n      res.status(201).json({ ref: req.body.ref, lines: true });"]),
  m(V2, "null", ["page.next ?? null", "page.next"]),
  m(V2, "shape", ["data: page.items", "items: page.items"]),
  m(V2, "layer", ["validate({ query: listQuery }), async", "async"]),
  m(V2, "mount", ["app.use(\"/v2\", v2Router(service));", "app.use(\"/v3\", v2Router(service));"]),
  m(V2, "mount", ["app.use(\"/v1\", ordersRouter", "app.use(\"/v0\", ordersRouter"]),
  m(V2, "options", ["{ strict: true, caseSensitive: true }", "{ caseSensitive: true }"]),
  m(V2, "options", ["{ strict: true, caseSensitive: true }", "{ strict: true }"]),
  m(V2, "options", ["{ strict: true, caseSensitive: true }", "{}"]),
  m(V2, "status", ["res.status(200).json({ data", "res.status(201).json({ data"]),
  m(V2, "forward", ["service.list({ limit, cursor })", "service.list({ limit })"]),
  m(V2, "forward", ["service.list({ limit, cursor })", "service.list({ cursor, limit: 2 })"]),
  m(COLLECT, "order", ["const PLACES = [\"params\", \"query\", \"body\"] as const;",
    "const PLACES = [\"body\", \"query\", \"params\"] as const;"]),
  m(COLLECT, "first", ["const first = failed[0];", "const first = failed.at(-1);"]),
  m(COLLECT, "issues", ["failed.flatMap((place) => place.issues)", "first.issues"]),
  m(COLLECT, "codes", ["codes[first.where] ?? DEFAULT_CODES[first.where]",
    "DEFAULT_CODES[first.where]"]),
  m(COLLECT, "replace", ["parsed.push([where, result.data])",
    "parsed.push([where, req[where]])"]),
  m(COLLECT, "partial", ["if (result.success) parsed.push([where, result.data]);",
    "if (result.success) req[where] = result.data as never;"]),
  m(COLLECT, "assign", ["        Object.defineProperty(req, \"query\", {\n          value: data,\n          configurable: true,\n          enumerable: true,\n        });",
    "        req.query = data as never;"]),
  m(MID, "header", ["\"x-request-id\": \"ex-6\"", "\"x-request-id\": \"ex-7\""]),
  m(MID, "header", ["\"x-request-id\"", "\"x-request-ids\""]),
  m(MID, "id", ["row[\"requestId\"] === \"ex-6\"", "row[\"requestId\"] === \"ex-7\""]),
  m(MID, "msg", ["row[\"msg\"] === \"request failed\"", "row[\"msg\"] === \"request failedX\""]),
  m(MID, "level", ["row?.[\"level\"] === \"error\"", "row?.[\"level\"] === \"warn\""]),
  m(MID, "code", ["row[\"code\"] === \"INTERNAL\"", "row[\"code\"] === \"UNKNOWN\""]),
  m(MID, "second", ["!text.includes(\"error\") &&", ""]),
  m(MID, "path", ["/orders/export`", "/orders/exports`"]),
  m(MID, "cut", ["cut = true;", "cut = false;"]),
  m(MID, "wait", ["    await sleep(100); // a second row, if the app writes one, is written by now\n", ""]),
  m(MID, "close", ["    await target.close();\n", ""]),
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
