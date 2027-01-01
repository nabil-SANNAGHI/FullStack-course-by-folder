// file: examples/5.1/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.1.14): semantic changes
// the generator of ../mutate.mjs does not invent. Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.1/solutions";
const TRAIL = `${S}/ex-trail/trail.mts`;
const JSON_ = `${S}/ex-json/require-json.mts`;
const PORT = `${S}/ex-port/files-router.mts`;
const TABLE = `${S}/ex-table/route-table.mts`;
const TIMING = `${S}/ex-timing/timing.mts`;
const DRAIN = `${S}/ex-drain/drain-test.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(TRAIL, "next", ["else next(leave);", "else next();"]),
  m(TRAIL, "next", ["mark(\"G2\", \"route\")", "mark(\"G2\")"]),
  m(TRAIL, "next", ["mark(\"S1\", \"router\")", "mark(\"S1\")"]),
  m(TRAIL, "mount", ["app.use(\"/m\", mark(\"M\"));", "app.use(mark(\"M\"));"]),
  m(TRAIL, "mount", ["app.use(\"/m\", sub);", "app.use(sub);"]),
  m(TRAIL, "prediction", ["\"H\", \"S1\"", "\"S1\", \"H\""]),
  m(TRAIL, "prediction", ["\"G2\", \"H\"", "\"G2\", \"G3\", \"H\""]),
  m(JSON_, "check", ["req.is([\"json\", \"+json\"]) === false",
    "req.is([\"json\", \"+json\"]) !== \"json\""]),
  m(JSON_, "check", ["req.is([\"json\", \"+json\"]) === false",
    "req.is([\"json\", \"+json\"]) == null"]),
  m(JSON_, "types", ["req.is([\"json\", \"+json\"])", "req.is(\"json\")"]),
  m(JSON_, "types", ["req.is([\"json\", \"+json\"])", "req.is(\"application/json\")"]),
  m(JSON_, "status", ["res.status(415)", "res.status(400)"]),
  m(JSON_, "return", ["    return;\n  }\n  next();", "  }\n  next();"]),
  m(PORT, "wrapper", [
    "  router.get(\"/files/*splat\", async (req, res) => {\n" +
    "    const path = (req.params[\"splat\"] as unknown as string[]).join(\"/\");\n" +
    "    res.json({ path, text: await load(path) });\n  });",
    "  router.get(\"/files/*splat\", (req, res, next) => {\n" +
    "    const path = (req.params[\"splat\"] as unknown as string[]).join(\"/\");\n" +
    "    load(path).then((text) => res.json({ path, text })).catch(next);\n  });"]),
  m(PORT, "splat", [".join(\"/\")", ".join(\",\")"]),
  m(PORT, "optional", ["\"/orders{/:ref}\"", "\"/orders/:ref\""]),
  m(PORT, "optional", ["?? null", "?? \"\""]),
  m(PORT, "status", ["res.status(201).json({ created: true })",
    "res.json({ created: true })"]),
  m(TABLE, "guard", ["return [\"no listRoutes\"];", "return [];"]),
  m(TABLE, "mount", ["[`mount ${path}`, ...routeTable(entry.router, path)]",
    "routeTable(entry.router, path)"]),
  m(TABLE, "prefix", ["routeTable(entry.router, path)]", "routeTable(entry.router)]"]),
  m(TABLE, "prefix", ["const path = prefix + String(entry.path);",
    "const path = String(entry.path);"]),
  m(TABLE, "methods", ["(entry.methods ?? []).join(\",\")", "(entry.methods ?? [])[0]"]),
  m(TIMING, "event", ["res.on(\"close\", () => {", "res.on(\"finish\", () => {"]),
  m(TIMING, "twice", ["    next();\n  };",
    "    res.on(\"finish\", () => log(`${req.method} ${req.originalUrl} 200 0ms`));\n" +
    "    next();\n  };"]),
  m(TIMING, "outcome", ["res.writableFinished ? String(res.statusCode) : \"aborted\"",
    "res.headersSent ? String(res.statusCode) : \"aborted\""]),
  m(TIMING, "outcome", ["res.writableFinished ?", "res.writableEnded ?"]),
  m(TIMING, "url", ["req.originalUrl", "req.url"]),
  m(DRAIN, "order", ["    void drain(server, health).catch(() => undefined);\n",
    "    await drain(server, health).catch(() => undefined);\n"]),
  m(DRAIN, "request", ["    socket.write(get(\"/later\"));\n", ""]),
  m(DRAIN, "wait", ["    await started.promise;\n", ""]),
  m(DRAIN, "header", ["/^connection: close\\r$/im.test(second)", "true"]),
  m(DRAIN, "header", ["/^connection: close\\r$/im.test(second)",
    "/^connection: keep-alive\\r$/im.test(second)"]),
  m(DRAIN, "body", ["first.endsWith(\"{\\\"done\\\":true}\")", "true"]),
  m(DRAIN, "cleanup", ["    server.closeAllConnections();\n    server.close();\n", ""]),
  m(DRAIN, "ready", ["  health.markReady();\n", ""]),
  m(DRAIN, "probes", ["  withProbes(server, health);\n", ""]),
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
